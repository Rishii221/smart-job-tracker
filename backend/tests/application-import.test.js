import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createApplicationImportService } from "../src/services/application-import.service.js";

const workspaceId = "workspace-one";
const valid = {
  id: "legacy-1", company: "Acme", title: "Engineer",
  type: "Full-time", applied: "2024-02-29", status: "Applied",
};
let rows;
let server;
let url;
let failInsert;

const prisma = {
  async $transaction(callback) {
    const snapshot = structuredClone(rows);
    const application = {
      async findMany({ where }) {
        assert.equal(where.workspaceId, workspaceId);
        return structuredClone(snapshot.filter((row) =>
          row.workspaceId === where.workspaceId && where.id.in.includes(row.id)));
      },
      async createMany({ data, skipDuplicates }) {
        assert.equal(skipDuplicates, true);
        if (failInsert) throw new Error("simulated insert failure");
        let count = 0;
        for (const row of data) {
          assert.equal(row.workspaceId, workspaceId);
          if (!snapshot.some((entry) => entry.workspaceId === row.workspaceId && entry.id === row.id)) {
            snapshot.push(structuredClone(row));
            count++;
          }
        }
        return { count };
      },
    };
    const result = await callback({ application });
    rows = snapshot;
    return result;
  },
};

beforeEach(() => {
  rows = [];
  failInsert = false;
});

before(async () => {
  const applicationImportService = createApplicationImportService({ workspaceId, prisma });
  server = createApp({ workspaceId, applicationImportService }).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  url = "http://127.0.0.1:" + server.address().port + "/api/applications/import";
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function submit(applications) {
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ applications }),
  });
  return { status: response.status, body: await response.json() };
}

test("imports legacy IDs and skips identical normalized records on retry", async () => {
  assert.deepEqual(await submit([valid]), {
    status: 200, body: { success: true, imported: 1, unchanged: 0, conflicting: 0 },
  });
  assert.equal(rows[0].id, valid.id);
  assert.equal(rows[0].applied.toISOString(), "2024-02-29T00:00:00.000Z");
  assert.deepEqual((await submit([{ ...valid, company: " Acme ", notes: "" }])).body, {
    success: true, imported: 0, unchanged: 1, conflicting: 0,
  });
});

test("rejects duplicate IDs, invalid records and empty batches before writing", async () => {
  const duplicate = await submit([valid, valid]);
  assert.equal(duplicate.status, 400);
  assert.equal(duplicate.body.details.issues[0].firstIndex, 0);
  const invalid = await submit([{ ...valid, applied: "2023-02-29" }, { ...valid, id: "other", url: "ftp://example.com" }]);
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.details.issues.length, 2);
  assert.equal((await submit([])).status, 400);
  assert.equal(rows.length, 0);
});

test("conflicts roll back newly inserted records without overwriting existing data", async () => {
  await submit([valid]);
  const result = await submit([{ ...valid, id: "new" }, { ...valid, title: "Different" }]);
  assert.equal(result.status, 409);
  assert.deepEqual(result.body.details, {
    imported: 0, unchanged: 0, conflicting: 1, conflicts: [{ index: 1, id: valid.id }],
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, valid.title);
});

test("database failures leave the collection unchanged", async () => {
  await submit([valid]);
  failInsert = true;
  assert.equal((await submit([{ ...valid, id: "new" }])).status, 500);
  assert.equal(rows.length, 1);
});
