import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { createSettingsService } from "../src/services/settings.service.js";

const workspaceId = "current-workspace";
const otherId = "other-workspace";
let rows;
let failDatabase;
let server;
let url;

beforeEach(() => {
  rows = new Map([
    [workspaceId, {
      workspaceId, displayName: "Jordan Lee", email: null,
      theme: "LIGHT", defaultStatus: "APPLIED",
    }],
    [otherId, {
      workspaceId: otherId, displayName: "Other", email: "other@example.com",
      theme: "DARK", defaultStatus: "OFFER",
    }],
  ]);
  failDatabase = false;
});

const prisma = {
  workspaceSettings: {
    async findUnique({ where }) {
      assert.deepEqual(where, { workspaceId });
      if (failDatabase) throw new Error("private database details");
      return structuredClone(rows.get(where.workspaceId) ?? null);
    },
    async update({ where, data }) {
      assert.deepEqual(where, { workspaceId });
      if (failDatabase) throw new Error("private database details");
      const row = rows.get(where.workspaceId);
      if (!row) throw Object.assign(new Error("missing"), { code: "P2025" });
      Object.assign(row, data);
      return structuredClone(row);
    },
  },
};

before(async () => {
  const settingsService = createSettingsService({ workspaceId, prisma });
  server = createApp({ environment: "test", workspaceId, settingsService }).listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  url = "http://127.0.0.1:" + server.address().port + "/api/settings";
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

async function request(method, body, query = "") {
  const response = await fetch(url + query, {
    method,
    ...(body === undefined ? {} : {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  return { status: response.status, body: await response.json() };
}

const defaults = {
  profile: { name: "Jordan Lee", email: "" },
  theme: "light",
  defaultStatus: "Applied",
};

test("GET returns frontend-compatible settings", async () => {
  assert.deepEqual(await request("GET"), { status: 200, body: defaults });
});

test("PATCH updates and trims the profile name without changing other settings", async () => {
  const result = await request("PATCH", { profile: { name: "  Alex  " } });
  assert.deepEqual(result, { status: 200, body: { ...defaults, profile: { name: "Alex", email: "" } } });
});

test("PATCH updates and clears email using null in storage", async () => {
  const result = await request("PATCH", { profile: { email: "  alex@example.com  " } });
  assert.equal(result.body.profile.email, "alex@example.com");
  assert.equal(rows.get(workspaceId).email, "alex@example.com");
  assert.equal((await request("PATCH", { profile: { email: "" } })).body.profile.email, "");
  assert.equal(rows.get(workspaceId).email, null);
});

test("PATCH maps theme values", async () => {
  const result = await request("PATCH", { theme: "dark" });
  assert.equal(result.body.theme, "dark");
  assert.equal(rows.get(workspaceId).theme, "DARK");
});

test("PATCH maps all default statuses", async () => {
  for (const [label, value] of [["Applied", "APPLIED"], ["Interview", "INTERVIEW"], ["Offer", "OFFER"], ["Rejected", "REJECTED"]]) {
    const result = await request("PATCH", { defaultStatus: label });
    assert.equal(result.body.defaultStatus, label);
    assert.equal(rows.get(workspaceId).defaultStatus, value);
  }
});

test("partial nested updates preserve omitted fields", async () => {
  await request("PATCH", { profile: { name: "Alex", email: "alex@example.com" }, theme: "dark" });
  const result = await request("PATCH", { defaultStatus: "Interview", profile: { name: "Taylor" } });
  assert.deepEqual(result.body, {
    profile: { name: "Taylor", email: "alex@example.com" },
    theme: "dark", defaultStatus: "Interview",
  });
});

test("rejects invalid email and non-string email", async () => {
  for (const email of ["invalid", "a@b", "a b@example.com", 3, null]) {
    assert.equal((await request("PATCH", { profile: { email } })).status, 400);
  }
});

test("rejects invalid theme and default status", async () => {
  for (const body of [{ theme: "Dark" }, { theme: 1 }, { defaultStatus: "APPLIED" }, { defaultStatus: null }]) {
    assert.equal((await request("PATCH", body)).status, 400);
  }
});

test("rejects empty, overlong and non-string names", async () => {
  for (const name of ["", "   ", "x".repeat(81), 12, null]) {
    assert.equal((await request("PATCH", { profile: { name } })).status, 400);
  }
  assert.equal((await request("PATCH", { profile: { name: "x".repeat(80) } })).status, 200);
});

test("rejects unknown fields, workspace overrides and invalid shapes", async () => {
  for (const body of [
    {}, [], { profile: {} }, { profile: null }, { profile: [] },
    { profile: { name: "Alex", admin: true } }, { workspaceId: otherId },
    { profile: { workspaceId: otherId } }, { theme: "dark", extra: true },
  ]) assert.equal((await request("PATCH", body)).status, 400);
  assert.equal((await request("GET", undefined, "?workspaceId=" + otherId)).status, 400);
  assert.deepEqual((await request("GET")).body, defaults);
});

test("only the current workspace settings are read and updated", async () => {
  const other = structuredClone(rows.get(otherId));
  await request("PATCH", { profile: { name: "Current" } });
  assert.deepEqual(rows.get(otherId), other);
  assert.equal((await request("GET")).body.profile.name, "Current");
});

test("missing settings return 404 without creating records", async () => {
  rows.delete(workspaceId);
  assert.equal((await request("GET")).status, 404);
  assert.equal((await request("PATCH", { theme: "dark" })).status, 404);
  assert.equal(rows.has(workspaceId), false);
  assert.equal(rows.size, 1);
});

test("database errors return generic 500 responses", async () => {
  failDatabase = true;
  for (const result of [await request("GET"), await request("PATCH", { theme: "dark" })]) {
    assert.deepEqual(result, { status: 500, body: { success: false, message: "Internal server error" } });
  }
});
