import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createApplicationService } from "../src/services/application.service.js";

const workspaceId = "workspace-one";
const rows = [
  ["a", workspaceId, "Google", "Engineer", "APPLIED", "2027-01-01"],
  ["b", workspaceId, "Acme", "Google Cloud Specialist", "INTERVIEW", "2027-01-15"],
  ["c", workspaceId, "Beta", "Designer", "OFFER", "2027-01-31"],
  ["d", workspaceId, "Acme", "Developer", "APPLIED", "2027-02-01"],
  ["e", workspaceId, "100% Labs", "Analyst", "REJECTED", "2027-01-15"],
  ["z", "workspace-two", "Google", "Engineer", "APPLIED", "2027-01-15"],
].map(([id, owner, company, title, status, date]) => ({
  id, workspaceId: owner, company, title, status,
  type: "FULL_TIME", applied: new Date(date + "T00:00:00.000Z"),
  interviewDate: null, location: null, salary: null, description: null,
  url: null, notes: null, tone: null,
}));

let server;
let baseUrl;
let lastQuery;
const statusOrder = ["APPLIED", "INTERVIEW", "OFFER", "REJECTED"];
const prisma = {
  application: {
    async findMany(query) {
      lastQuery = query;
      const { where, orderBy } = query;
      assert.equal(where.workspaceId, workspaceId);
      let result = rows.filter((row) => row.workspaceId === where.workspaceId);
      if (where.OR) {
        result = result.filter((row) => where.OR.some((condition) => {
          const [field, filter] = Object.entries(condition)[0];
          assert.equal(filter.mode, "insensitive");
          const literal = filter.contains.replace(/\\([\\%_])/g, "$1");
          return row[field].toLowerCase().includes(literal.toLowerCase());
        }));
      }
      if (where.status) result = result.filter((row) => row.status === where.status);
      if (where.applied) {
        result = result.filter((row) =>
          (!where.applied.gte || row.applied >= where.applied.gte) &&
          (!where.applied.lte || row.applied <= where.applied.lte));
      }
      return result.sort((a, b) => {
        for (const entry of orderBy) {
          const [field, direction] = Object.entries(entry)[0];
          let comparison;
          if (field === "status") {
            comparison = statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
          } else if (field === "applied") {
            comparison = a.applied - b.applied;
          } else {
            comparison = a[field].localeCompare(b[field]);
          }
          if (comparison) return comparison * (direction === "asc" ? 1 : -1);
        }
        return 0;
      });
    },
  },
};

before(async () => {
  const applicationService = createApplicationService({ workspaceId, prisma });
  server = createApp({ workspaceId, applicationService }).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = "http://127.0.0.1:" + server.address().port + "/api/applications";
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function get(query = "") {
  const response = await fetch(baseUrl + (query ? "?" + query : ""));
  return { status: response.status, body: await response.json() };
}

async function ids(query) {
  const result = await get(query);
  assert.equal(result.status, 200);
  return result.body.applications.map((row) => row.id);
}

test("search trims whitespace and matches company and title case-insensitively", async () => {
  assert.deepEqual(await ids("search=%20gOoGlE%20"), ["b", "a"]);
  assert.deepEqual(await ids("search=sPeCiAlIsT"), ["b"]);
});

test("empty search returns all current-workspace records with default date ordering", async () => {
  assert.deepEqual(await ids("search=%20%20"), ["d", "c", "b", "e", "a"]);
  assert.deepEqual(lastQuery.orderBy, [{ applied: "desc" }, { id: "asc" }]);
});

test("search treats pattern characters as literal text", async () => {
  assert.deepEqual(await ids("search=100%25"), ["e"]);
});

test("filters status and inclusive date bounds", async () => {
  assert.deepEqual(await ids("status=Applied"), ["d", "a"]);
  assert.deepEqual(await ids("fromDate=2027-01-01&toDate=2027-01-31"), ["c", "b", "e", "a"]);
  assert.deepEqual(await ids("fromDate=2027-01-31"), ["d", "c"]);
  assert.deepEqual(await ids("toDate=2027-01-01"), ["a"]);
});

test("combines search, status, dates and sorting", async () => {
  assert.deepEqual(await ids("search=google&status=Interview&fromDate=2027-01-01&toDate=2027-01-31&sortBy=company&order=asc"), ["b"]);
  assert.equal(lastQuery.where.status, "INTERVIEW");
  assert.equal(lastQuery.where.workspaceId, workspaceId);
});

test("sorts by company, applied date and status in both directions", async () => {
  assert.deepEqual(await ids("sortBy=company&order=asc"), ["e", "b", "d", "c", "a"]);
  assert.deepEqual(await ids("sortBy=company&order=desc"), ["a", "c", "b", "d", "e"]);
  assert.deepEqual(await ids("sortBy=applied&order=asc"), ["a", "b", "e", "c", "d"]);
  assert.deepEqual(await ids("sortBy=status&order=asc"), ["a", "d", "b", "c", "e"]);
  assert.deepEqual(await ids("sortBy=status&order=desc"), ["e", "c", "b", "a", "d"]);
});

test("rejects invalid status, dates, range, sorting and unknown query fields", async () => {
  for (const query of [
    "status=Pending", "status=", "fromDate=2027-02-29", "toDate=2027-1-01",
    "fromDate=2027-02-01&toDate=2027-01-01", "sortBy=title", "order=up",
    "unknown=value", "search=a&search=b", "search=" + "x".repeat(201),
  ]) {
    const result = await get(query);
    assert.equal(result.status, 400, query);
    assert.equal(result.body.success, false);
  }
});

test("all query combinations remain scoped to the current workspace", async () => {
  assert.deepEqual(await ids("search=Google&status=Applied"), ["a"]);
  assert.equal(lastQuery.where.workspaceId, workspaceId);
});
