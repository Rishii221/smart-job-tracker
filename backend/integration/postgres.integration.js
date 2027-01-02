import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getTestDatabaseUrl, verifyTestDatabase } from "../scripts/database-target.js";
import { initializeWorkspace } from "../src/services/workspace.service.js";
import { createApplicationService } from "../src/services/application.service.js";
import { createApplicationImportService } from "../src/services/application-import.service.js";
import { createApplicationReplacementService } from "../src/services/application-replacement.service.js";
import { createSettingsService } from "../src/services/settings.service.js";
import { createApp } from "../src/app.js";
import { startServer } from "../src/server.js";

let prisma;
let lock;
let server;
let base;
let workspaceId;
const createdWorkspaces = new Set();
const createdApplications = new Set();

async function verifyPrismaTarget() {
  const rows = await prisma.$queryRaw`SELECT current_database() AS database`;
  assert.equal(rows[0]?.database, "smart_job_tracker_test");
}

before(async () => {
  assert.equal(process.env.INTEGRATION_TEST_RUN, "1", "Use npm run test:integration");
  assert.equal(process.env.DATABASE_URL, "", "Development connection must be disabled");
  await verifyTestDatabase();
  const url = getTestDatabaseUrl();
  lock = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  await lock.connect();
  const acquired = await lock.query("SELECT pg_try_advisory_lock(1397379668, 2) AS acquired");
  assert.equal(acquired.rows[0].acquired, true, "Another integration run is active");

  prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  await verifyPrismaTarget();
  const counts = await Promise.all([
    prisma.workspace.count(),
    prisma.application.count(),
    prisma.workspaceSettings.count(),
  ]);
  assert.deepEqual(counts, [0, 0, 0], "Test database must be empty before this run");

  const results = await Promise.allSettled(
    Array.from({ length: 4 }, () => initializeWorkspace({ prisma })),
  );
  for (const result of results) {
    if (result.status === "fulfilled") createdWorkspaces.add(result.value.id);
  }
  assert.equal(results.every((result) => result.status === "fulfilled"), true, "Workspace initialization failed");
  assert.equal(createdWorkspaces.size, 1, "Concurrent initialization must reuse one workspace");
  workspaceId = [...createdWorkspaces][0];

  server = await startServer({
    environment: { port: 0, nodeEnv: "test" },
    initialize: () => initializeWorkspace({ prisma }),
    createApplication: (options) => createApp({
      ...options,
      applicationService: createApplicationService({ workspaceId: options.workspaceId, prisma }),
      applicationImportService: createApplicationImportService({ workspaceId: options.workspaceId, prisma }),
      applicationReplacementService: createApplicationReplacementService({ workspaceId: options.workspaceId, prisma }),
      settingsService: createSettingsService({ workspaceId: options.workspaceId, prisma }),
    }),
  });
  base = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  try {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (prisma && createdWorkspaces.size) {
      await verifyTestDatabase();
      await verifyPrismaTarget();
      const owners = [...createdWorkspaces];
      try {
        await prisma.$transaction(async (transaction) => {
          const target = await transaction.$queryRaw`SELECT current_database() AS database`;
          assert.equal(target[0]?.database, "smart_job_tracker_test");
          if (createdApplications.size) {
            await transaction.application.deleteMany({
              where: { workspaceId: { in: owners }, id: { in: [...createdApplications] } },
            });
          }
          const remaining = await transaction.application.count({ where: { workspaceId: { in: owners } } });
          assert.equal(remaining, 0, "Unexpected applications remain");
          await transaction.workspaceSettings.deleteMany({ where: { workspaceId: { in: owners } } });
          await transaction.workspace.deleteMany({ where: { id: { in: owners } } });
          assert.equal(await transaction.workspace.count(), 0, "Unexpected workspaces remain");
        });
      } catch {
        throw new Error("Integration cleanup failed and was rolled back. Check the dedicated test database for remaining test records.");
      }
    }
  } finally {
    if (prisma) await prisma.$disconnect();
    if (lock) await lock.end().catch(() => {});
  }
});

async function request(method, path, body) {
  const response = await fetch(base + path, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const payload = await response.json();
  if (method === "POST" && response.status === 201 && payload.application?.id) {
    createdApplications.add(payload.application.id);
  }
  return { status: response.status, body: payload };
}

const valid = {
  company: "Example Integration",
  title: "Developer",
  type: "Full-time",
  applied: "2027-01-15",
  status: "Applied",
};

async function create(overrides = {}) {
  const result = await request("POST", "/api/applications", { ...valid, ...overrides });
  assert.equal(result.status, 201);
  return result.body.application;
}

test("workspace initialization is repeatable and creates one settings row", async () => {
  const workspaces = await Promise.all(Array.from({ length: 3 }, () => initializeWorkspace({ prisma })));
  assert.equal(workspaces.every((workspace) => workspace.id === workspaceId), true);
  assert.equal(await prisma.workspace.count(), 1);
  assert.equal(await prisma.workspaceSettings.count(), 1);
  assert.equal((await request("GET", "/api/health")).status, 200);
});

test("creates, reads, updates and deletes applications through HTTP", async () => {
  const app = await create({ interviewDate: "2027-03-14", notes: "", salary: "Negotiable" });
  assert.equal(app.applied, "2027-01-15");
  assert.equal(app.interviewDate, "2027-03-14");
  assert.equal(app.notes, "");
  assert.equal(app.url, "");
  assert.equal(app.salary, "Negotiable");
  const path = "/api/applications/" + app.id;
  assert.deepEqual((await request("GET", path)).body.application, app);
  const updated = await request("PATCH", path, { status: "Interview", applied: "2027-11-07" });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.application.applied, "2027-11-07");
  assert.equal(updated.body.application.status, "Interview");
  assert.equal((await request("DELETE", path)).status, 200);
  createdApplications.delete(app.id);
  assert.equal((await request("GET", path)).status, 404);
  assert.equal((await request("PATCH", path, { title: "Other" })).status, 404);
  assert.equal((await request("DELETE", path)).status, 404);
});

test("validates application fields and query parameters", async () => {
  for (const data of [
    { ...valid, company: "" }, { ...valid, title: undefined },
    { ...valid, status: "Unknown" }, { ...valid, type: "Other" },
    { ...valid, applied: "2027-02-29" }, { ...valid, interviewDate: "not-a-date" },
    { ...valid, url: "ftp://example.com" },
  ]) assert.equal((await request("POST", "/api/applications", data)).status, 400);
  assert.equal((await request("GET", "/api/applications?fromDate=2027-02-01&toDate=2027-01-01")).status, 400);
});

test("searches, filters and sorts stored applications", async () => {
  const a = await create({ company: "Alpha", title: "Platform Engineer", applied: "2027-01-01" });
  const b = await create({ company: "Beta", title: "Cloud Engineer", applied: "2027-01-31", status: "Interview" });
  const c = await create({ company: "Gamma", title: "Designer", applied: "2027-02-01" });
  const list = async (query) => {
    const result = await request("GET", "/api/applications?" + query);
    assert.equal(result.status, 200);
    return result.body.applications.map((item) => item.id);
  };
  assert.deepEqual(await list("search=aLpHa"), [a.id]);
  assert.deepEqual(await list("search=cloud"), [b.id]);
  assert.deepEqual(await list("status=Interview"), [b.id]);
  assert.deepEqual(await list("fromDate=2027-01-01&toDate=2027-01-31&sortBy=applied&order=asc"), [a.id, b.id]);
  assert.deepEqual(await list("search=engineer&status=Applied"), [a.id]);
  assert.deepEqual(await list("sortBy=company&order=desc"), [c.id, b.id, a.id]);
  assert.deepEqual(await list("sortBy=company&order=asc"), [a.id, b.id, c.id]);
  assert.deepEqual(await list("sortBy=status&order=asc"), [a.id, c.id].sort().concat(b.id));
  await create({ company: "Alpha", title: "Another", applied: "2027-01-01" });
  const first = await list("sortBy=company&order=asc");
  assert.deepEqual(await list("sortBy=company&order=asc"), first);
});

test("reads and partially updates settings in the frontend shape", async () => {
  const initial = await request("GET", "/api/settings");
  assert.deepEqual(initial.body, {
    profile: { name: "Jordan Lee", email: "" }, theme: "light", defaultStatus: "Applied",
  });
  const profile = await request("PATCH", "/api/settings", { profile: { name: "Integration", email: "test@example.com" } });
  assert.equal(profile.status, 200);
  const updated = await request("PATCH", "/api/settings", { theme: "dark", defaultStatus: "Offer" });
  assert.deepEqual(updated.body, {
    profile: { name: "Integration", email: "test@example.com" }, theme: "dark", defaultStatus: "Offer",
  });
  const cleared = await request("PATCH", "/api/settings", { profile: { email: "" } });
  assert.equal(cleared.body.profile.email, "");
  assert.equal(cleared.body.theme, "dark");
  assert.equal((await request("PATCH", "/api/settings", { theme: "unknown" })).status, 400);
});


test("initialization restores missing workspace settings", async () => {
  await verifyPrismaTarget();
  await prisma.workspaceSettings.delete({ where: { workspaceId } });
  const restored = await initializeWorkspace({ prisma });
  assert.equal(restored.id, workspaceId);
  assert.equal(restored.settings.displayName, "Jordan Lee");
  assert.equal(restored.settings.defaultStatus, "APPLIED");
  assert.equal(await prisma.workspaceSettings.count({ where: { workspaceId } }), 1);
});

test("round-trips date-only values including leap days and daylight-saving dates", async () => {
  for (const date of ["2024-02-29", "2027-03-14", "2027-11-07"]) {
    const app = await create({ applied: date, interviewDate: date });
    const result = await request("GET", "/api/applications/" + app.id);
    assert.equal(result.body.application.applied, date);
    assert.equal(result.body.application.interviewDate, date);
  }
});

test("matches literal search text and orders equal values by ID", async () => {
  const a = await create({ company: "100% Labs", title: "Data_Analyst" });
  const b = await create({ company: "100% Labs", title: "Data_Analyst" });
  await create({ company: "1000 Labs", title: "DataXAnalyst" });
  const result = await request("GET", "/api/applications?search=" + encodeURIComponent("100% Labs") + "&sortBy=company&order=desc");
  assert.deepEqual(result.body.applications.map((row) => row.id), [a.id, b.id].sort());
  const title = await request("GET", "/api/applications?search=" + encodeURIComponent("Data_Analyst"));
  assert.deepEqual(title.body.applications.map((row) => row.id).sort(), [a.id, b.id].sort());
});

test("creation uses the workspace default unless status is explicit", async () => {
  await request("PATCH", "/api/settings", { defaultStatus: "Offer" });
  const { status: _status, ...withoutStatus } = valid;
  const omitted = await request("POST", "/api/applications", withoutStatus);
  assert.equal(omitted.status, 201);
  assert.equal(omitted.body.application.status, "Offer");
  const explicit = await create({ status: "Rejected" });
  assert.equal(explicit.status, "Rejected");
  assert.equal((await request("POST", "/api/applications", { ...valid, status: null })).status, 400);
});

test("imports legacy IDs idempotently and rolls back conflicting batches", async () => {
  await verifyPrismaTarget();
  const legacy = { ...valid, id: "legacy-transfer-one" };
  const newRecord = { ...valid, id: "legacy-transfer-two" };
  createdApplications.add(legacy.id);
  createdApplications.add(newRecord.id);
  const send = (applications) => request("POST", "/api/applications/import", { applications });
  assert.deepEqual((await send([legacy])).body, {
    success: true, imported: 1, unchanged: 0, conflicting: 0,
  });
  assert.deepEqual((await send([legacy])).body, {
    success: true, imported: 0, unchanged: 1, conflicting: 0,
  });
  const conflict = await send([newRecord, { ...legacy, title: "Different" }]);
  assert.equal(conflict.status, 409);
  assert.equal(conflict.body.details.imported, 0);
  assert.deepEqual(conflict.body.details.conflicts, [{ index: 1, id: legacy.id }]);
  assert.equal((await request("GET", "/api/applications/" + newRecord.id)).status, 404);
  const original = await request("GET", "/api/applications/" + legacy.id);
  assert.equal(original.body.application.title, legacy.title);
  assert.equal(original.body.application.applied, legacy.applied);
  assert.equal((await send([legacy, legacy])).status, 400);
  assert.equal((await send([{ ...legacy, applied: "bad" }])).status, 400);
  assert.equal((await send([])).status, 400);
});

test("imports are scoped to the active workspace", async () => {
  await verifyPrismaTarget();
  const other = await prisma.workspace.create({ data: { settings: { create: {} } } });
  createdWorkspaces.add(other.id);
  const id = "legacy-transfer-shared";
  createdApplications.add(id);
  await prisma.application.create({
    data: {
      id, workspaceId: other.id, company: "Other", title: "Other",
      type: "FULL_TIME", status: "APPLIED", applied: new Date("2027-01-15T00:00:00Z"),
    },
  });
  const result = await request("POST", "/api/applications/import", {
    applications: [{ ...valid, id }],
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.imported, 1);
  const otherRecord = await prisma.application.findUnique({
    where: { workspaceId_id: { workspaceId: other.id, id } },
  });
  assert.equal(otherRecord.company, "Other");
});

test("replacement is atomic, preserves IDs and isolates workspaces", async () => {
  await verifyPrismaTarget();
  const other = await prisma.workspace.create({ data: { settings: { create: {} } } });
  createdWorkspaces.add(other.id);
  const otherId = "replacement-other";
  const firstId = "replacement-legacy-one";
  const secondId = "replacement-legacy-two";
  for (const id of [otherId, firstId, secondId]) createdApplications.add(id);
  await prisma.application.create({
    data: {
      id: otherId, workspaceId: other.id, company: "Other", title: "Other",
      type: "FULL_TIME", status: "APPLIED", applied: new Date("2027-01-15T00:00:00Z"),
    },
  });
  const send = (applications) => request("PUT", "/api/applications/replace", { applications });
  const previousCount = await prisma.application.count({ where: { workspaceId } });
  const first = { ...valid, id: firstId };
  const second = { ...valid, id: secondId };
  const result = await send([first, second]);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { success: true, imported: 2, replaced: previousCount });
  const list = await request("GET", "/api/applications");
  assert.deepEqual(list.body.applications.map((row) => row.id).sort(), [firstId, secondId].sort());
  assert.equal(list.body.applications[0].applied, valid.applied);

  for (const payload of [null, {}, { applications: [first, first] },
    { applications: [first, { ...second, applied: "invalid" }] }]) {
    const response = await request("PUT", "/api/applications/replace", payload);
    assert.equal(response.status, 400);
    assert.equal(await prisma.application.count({ where: { workspaceId } }), 2);
  }

  // Bypass HTTP validation to provoke an actual database unique-key failure
  // after the transactional delete, and verify PostgreSQL restores the rows.
  const { validateReplacementBatch } = await import("../src/validators/application-import.js");
  const records = validateReplacementBatch({ applications: [first, second] });
  records[1].id = records[0].id;
  await assert.rejects(createApplicationReplacementService({ workspaceId, prisma }).replaceBatch(records));
  const restored = await request("GET", "/api/applications");
  assert.deepEqual(restored.body.applications.map((row) => row.id).sort(), [firstId, secondId].sort());

  const cleared = await send([]);
  assert.deepEqual(cleared.body, { success: true, imported: 0, replaced: 2 });
  assert.equal(await prisma.application.count({ where: { workspaceId } }), 0);
  assert.equal(await prisma.application.count({ where: { workspaceId: other.id, id: otherId } }), 1);
});
