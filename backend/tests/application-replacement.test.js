import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createApplicationReplacementService } from "../src/services/application-replacement.service.js";
import { createApplicationImportService } from "../src/services/application-import.service.js";

const workspaceId = "workspace-one";
const valid = {
  id: "legacy-new", company: "Acme", title: "Engineer",
  type: "Full-time", applied: "2024-02-29", status: "Applied",
};
let rows;
let failInsert;
let server;
let base;

const prisma = {
  async $transaction(callback, options) {
    const snapshot = structuredClone(rows);
    const application = {
      async deleteMany({ where }) {
        assert.equal(where.workspaceId, workspaceId);
        const count = snapshot.filter((row) => row.workspaceId === where.workspaceId).length;
        for (let i = snapshot.length - 1; i >= 0; i--) {
          if (snapshot[i].workspaceId === where.workspaceId) snapshot.splice(i, 1);
        }
        return { count };
      },
      async createMany({ data }) {
        if (failInsert) throw new Error("simulated database failure");
        for (const row of data) {
          assert.equal(row.workspaceId, workspaceId);
          snapshot.push(structuredClone(row));
        }
        return { count: data.length };
      },
    };
    const result = await callback({ application }, options);
    rows = snapshot;
    return result;
  },
};

beforeEach(() => {
  rows = [
    { workspaceId, id: "old" },
    { workspaceId: "workspace-two", id: "other" },
  ];
  failInsert = false;
});

before(async () => {
  server = createApp({
    workspaceId,
    applicationReplacementService: createApplicationReplacementService({ workspaceId, prisma }),
    applicationImportService: createApplicationImportService({ workspaceId, prisma }),
  }).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  base = "http://127.0.0.1:" + server.address().port + "/api/applications";
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function replace(body) {
  const response = await fetch(base + "/replace", {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

test("replaces only the active workspace and preserves legacy IDs and counts", async () => {
  const result = await replace({ applications: [valid, { ...valid, id: "legacy-two" }] });
  assert.deepEqual(result, { status: 200, body: { success: true, imported: 2, replaced: 1 } });
  assert.deepEqual(rows.filter((row) => row.workspaceId === workspaceId).map((row) => row.id), ["legacy-new", "legacy-two"]);
  assert.equal(rows.find((row) => row.id === valid.id).applied.toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(rows.some((row) => row.id === "other"), true);
});

test("empty replacement clears only the active workspace", async () => {
  assert.deepEqual(await replace({ applications: [] }), {
    status: 200, body: { success: true, imported: 0, replaced: 1 },
  });
  assert.deepEqual(rows, [{ workspaceId: "workspace-two", id: "other" }]);
});

test("invalid payloads and duplicate IDs leave records unchanged", async () => {
  const previous = structuredClone(rows);
  for (const body of [null, {}, { applications: null }, { applications: [valid, valid] },
    { applications: [valid, { ...valid, id: "bad", applied: "invalid" }] },
    { applications: [], workspaceId: "workspace-two" }]) {
    assert.equal((await replace(body)).status, 400);
    assert.deepEqual(rows, previous);
  }
});

test("database failure after deletion rolls back the complete replacement", async () => {
  const previous = structuredClone(rows);
  failInsert = true;
  assert.equal((await replace({ applications: [valid] })).status, 500);
  assert.deepEqual(rows, previous);
});

test("empty import remains invalid", async () => {
  const response = await fetch(base + "/import", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ applications: [] }),
  });
  assert.equal(response.status, 400);
  assert.equal(rows.length, 2);
});
