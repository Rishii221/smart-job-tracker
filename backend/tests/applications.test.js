import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createApplicationService } from "../src/services/application.service.js";

const workspaceId = "workspace-one";
const otherWorkspace = "workspace-two";
const valid = {
  company: "Acme",
  title: "Developer",
  type: "Full-time",
  applied: "2024-02-29",
  status: "Applied",
};
let rows;
let server;
let baseUrl;
let failDatabase;

function seed(id, owner) {
  return {
    id, workspaceId: owner, company: "Example", title: "Engineer",
    type: "FULL_TIME", status: "APPLIED", applied: new Date("2024-01-02T00:00:00.000Z"),
    interviewDate: null, location: null, salary: null, description: null,
    url: null, notes: null, tone: null,
  };
}

function missing() {
  return Object.assign(new Error("database details"), { code: "P2025" });
}

function lookup(where) {
  assert.deepEqual(Object.keys(where), ["workspaceId_id"]);
  const key = where.workspaceId_id;
  assert.equal(key.workspaceId, workspaceId);
  return rows.find((row) => row.workspaceId === key.workspaceId && row.id === key.id);
}

const prisma = {
  application: {
    async findMany({ where }) {
      if (failDatabase) throw new Error("private database details");
      assert.deepEqual(where, { workspaceId });
      return structuredClone(rows.filter((row) => row.workspaceId === where.workspaceId));
    },
    async findUnique({ where }) {
      return structuredClone(lookup(where) ?? null);
    },
    async create({ data }) {
      assert.equal(data.workspaceId, workspaceId);
      const row = { ...seed(data.id, data.workspaceId), ...data };
      rows.push(row);
      return structuredClone(row);
    },
    async update({ where, data }) {
      const row = lookup(where);
      if (!row) throw missing();
      Object.assign(row, data);
      return structuredClone(row);
    },
    async delete({ where }) {
      const row = lookup(where);
      if (!row) throw missing();
      rows.splice(rows.indexOf(row), 1);
      return structuredClone(row);
    },
  },
};

beforeEach(() => {
  rows = [seed("legacy-id", workspaceId), seed("other-id", otherWorkspace), seed("legacy-id", otherWorkspace)];
  failDatabase = false;
});

before(async () => {
  const service = createApplicationService({ workspaceId, prisma });
  server = createApp({ environment: "test", workspaceId, applicationService: service }).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = "http://127.0.0.1:" + server.address().port + "/api/applications";
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function request(method, path = "", body) {
  const response = await fetch(baseUrl + path, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  return { status: response.status, body: await response.json() };
}

test("lists only the current workspace and preserves legacy IDs", async () => {
  const result = await request("GET");
  assert.equal(result.status, 200);
  assert.deepEqual(result.body.applications.map((row) => row.id), ["legacy-id"]);
  assert.equal(Object.hasOwn(result.body.applications[0], "workspaceId"), false);
});

test("gets an application by its string ID", async () => {
  const result = await request("GET", "/legacy-id");
  assert.equal(result.status, 200);
  assert.equal(result.body.application.id, "legacy-id");
  assert.equal(result.body.application.type, "Full-time");
  assert.equal(result.body.application.status, "Applied");
  assert.equal(result.body.application.location, "");
  assert.equal(result.body.application.interviewDate, "");
});

test("creates a valid application and serializes dates and optional fields", async () => {
  const result = await request("POST", "", {
    ...valid, company: "  Acme  ", interviewDate: "2024-03-10",
    url: "https://example.com/jobs/1", notes: " ", salary: "Negotiable", tone: "blue",
  });
  assert.equal(result.status, 201);
  const app = result.body.application;
  assert.match(app.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(app.company, "Acme");
  assert.equal(app.applied, "2024-02-29");
  assert.equal(app.interviewDate, "2024-03-10");
  assert.equal(app.notes, "");
  assert.equal(app.salary, "Negotiable");
  assert.equal(app.tone, "blue");
  assert.equal(rows.at(-1).applied.toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(rows.at(-1).notes, null);
  assert.equal(rows.at(-1).type, "FULL_TIME");
});

test("rejects missing or blank company and title", async () => {
  for (const payload of [
    { ...valid, company: undefined }, { ...valid, title: undefined },
    { ...valid, company: "  " }, { ...valid, title: 42 },
  ]) assert.equal((await request("POST", "", payload)).status, 400);
});

test("rejects invalid dates and non-date-only values", async () => {
  for (const payload of [
    { ...valid, applied: "2023-02-29" }, { ...valid, applied: "2024-13-01" },
    { ...valid, applied: "2024-2-01" }, { ...valid, applied: "2024-01-01T00:00:00Z" },
    { ...valid, interviewDate: "2024-04-31" }, { ...valid, applied: null },
  ]) assert.equal((await request("POST", "", payload)).status, 400);
});

test("rejects invalid enums, types, unknown fields and workspace overrides", async () => {
  for (const payload of [
    { ...valid, type: "FULL_TIME" }, { ...valid, status: "Pending" },
    { ...valid, notes: 123 }, { ...valid, workspaceId: otherWorkspace },
    { ...valid, id: "chosen-id" }, { ...valid, extra: true },
  ]) assert.equal((await request("POST", "", payload)).status, 400);
  assert.equal((await request("GET", "?workspaceId=workspace-two")).status, 400);
});

test("rejects invalid URLs and accepts empty optional values", async () => {
  for (const url of ["javascript:alert(1)", "ftp://example.com", "not a url", "https://"]) {
    assert.equal((await request("POST", "", { ...valid, url })).status, 400);
  }
  const result = await request("POST", "", { ...valid, url: "", interviewDate: "", location: "", notes: null });
  assert.equal(result.status, 201);
  for (const key of ["url", "interviewDate", "location", "notes"]) {
    assert.equal(result.body.application[key], "");
  }
});

test("patches only supplied fields and keeps date-only values unchanged", async () => {
  const result = await request("PATCH", "/legacy-id", {
    status: "Interview", interviewDate: "2024-11-03", location: "Remote",
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.application.status, "Interview");
  assert.equal(result.body.application.applied, "2024-01-02");
  assert.equal(result.body.application.interviewDate, "2024-11-03");
  assert.equal(result.body.application.location, "Remote");
  assert.equal(rows.find((row) => row.workspaceId === otherWorkspace && row.id === "legacy-id").status, "APPLIED");
});

test("rejects invalid and empty PATCH payloads without changing data", async () => {
  for (const payload of [{}, { company: "" }, { status: null }, { applied: "bad" }, { workspaceId: otherWorkspace }]) {
    assert.equal((await request("PATCH", "/legacy-id", payload)).status, 400);
  }
  assert.equal(rows[0].company, "Example");
});

test("deletes only the current workspace record", async () => {
  assert.equal((await request("DELETE", "/legacy-id")).status, 200);
  assert.equal((await request("GET", "/legacy-id")).status, 404);
  assert.equal(rows.some((row) => row.workspaceId === otherWorkspace && row.id === "legacy-id"), true);
});

test("unknown and other-workspace IDs return 404 for reads and mutations", async () => {
  for (const id of ["missing", "other-id"]) {
    assert.equal((await request("GET", "/" + id)).status, 404);
    assert.equal((await request("PATCH", "/" + id, { title: "Changed" })).status, 404);
    assert.equal((await request("DELETE", "/" + id)).status, 404);
  }
});

test("unexpected database errors return a generic 500", async () => {
  failDatabase = true;
  const result = await request("GET");
  assert.deepEqual(result, { status: 500, body: { success: false, message: "Internal server error" } });
});

test("unexpected PATCH and DELETE errors return consistent 500 responses", async () => {
  const originalUpdate = prisma.application.update;
  const originalDelete = prisma.application.delete;
  try {
    prisma.application.update = async () => { throw new Error("database failure"); };
    prisma.application.delete = async () => { throw new Error("database failure"); };
    for (const [method, body] of [["PATCH", { title: "Updated" }], ["DELETE", undefined]]) {
      assert.deepEqual(await request(method, "/legacy-id", body), {
        status: 500,
        body: { success: false, message: "Internal server error" },
      });
    }
  } finally {
    prisma.application.update = originalUpdate;
    prisma.application.delete = originalDelete;
  }
});

test("creation uses the workspace default only when status is omitted", async () => {
  prisma.workspaceSettings = {
    async findUnique({ where, select }) {
      assert.deepEqual(where, { workspaceId });
      assert.deepEqual(select, { defaultStatus: true });
      return { defaultStatus: "OFFER" };
    },
  };
  try {
    const { status: _status, ...withoutStatus } = valid;
    assert.equal((await request("POST", "", withoutStatus)).body.application.status, "Offer");
    assert.equal((await request("POST", "", { ...valid, status: "Rejected" })).body.application.status, "Rejected");
    prisma.workspaceSettings.findUnique = async () => null;
    assert.equal((await request("POST", "", withoutStatus)).body.application.status, "Applied");
    prisma.workspaceSettings.findUnique = async () => ({ defaultStatus: "INVALID" });
    assert.equal((await request("POST", "", withoutStatus)).body.application.status, "Applied");
    assert.equal((await request("POST", "", { ...valid, status: null })).status, 400);
  } finally {
    delete prisma.workspaceSettings;
  }
});
