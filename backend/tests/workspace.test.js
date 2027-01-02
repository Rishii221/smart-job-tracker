import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeWorkspace } from "../src/services/workspace.service.js";
import { describeStartupError, startServer } from "../src/server.js";

function createMockPrisma(initial = []) {
  const workspaces = structuredClone(initial);
  const calls = { creates: 0, settingsCreates: 0, locks: 0 };
  let queue = Promise.resolve();
  const transaction = {
    async $queryRaw(parts) {
      assert.match(parts.join(""), /pg_advisory_xact_lock/);
      calls.locks++;
      return [{ locked: 1 }];
    },
    workspace: {
      async findMany() {
        return structuredClone(workspaces.slice(0, 2));
      },
      async create({ data, include }) {
        assert.deepEqual(data, { settings: { create: {} } });
        assert.deepEqual(include, { settings: true });
        calls.creates++;
        const id = `workspace-${calls.creates}`;
        const workspace = {
          id,
          settings: {
            workspaceId: id,
            displayName: "Jordan Lee",
            email: null,
            theme: "LIGHT",
            defaultStatus: "APPLIED",
          },
        };
        workspaces.push(workspace);
        return structuredClone(workspace);
      },
    },
    workspaceSettings: {
      async create({ data: { workspaceId } }) {
        calls.settingsCreates++;
        const settings = {
          workspaceId,
          displayName: "Jordan Lee",
          email: null,
          theme: "LIGHT",
          defaultStatus: "APPLIED",
        };
        workspaces.find((workspace) => workspace.id === workspaceId).settings = settings;
        return structuredClone(settings);
      },
    },
  };

  return {
    calls,
    workspaces,
    $transaction(callback) {
      // Model the database lock by serializing mock transactions.
      const result = queue.then(() => callback(transaction));
      queue = result.catch(() => {});
      return result;
    },
  };
}

test("first initialization creates one workspace with schema-default settings", async () => {
  const prisma = createMockPrisma();
  const workspace = await initializeWorkspace({ prisma });
  assert.equal(prisma.workspaces.length, 1);
  assert.equal(prisma.calls.creates, 1);
  assert.deepEqual(workspace.settings, {
    workspaceId: workspace.id,
    displayName: "Jordan Lee",
    email: null,
    theme: "LIGHT",
    defaultStatus: "APPLIED",
  });
});

test("repeated and concurrent initialization reuse the workspace and settings", async () => {
  const prisma = createMockPrisma();
  const results = await Promise.all(
    Array.from({ length: 5 }, () => initializeWorkspace({ prisma })),
  );
  assert.equal(new Set(results.map((workspace) => workspace.id)).size, 1);
  assert.equal(prisma.workspaces.length, 1);
  assert.equal(prisma.calls.creates, 1);
  assert.equal(prisma.calls.settingsCreates, 0);
  assert.equal(prisma.calls.locks, 5);
});

test("an existing workspace without settings gets its defaults once", async () => {
  const prisma = createMockPrisma([{ id: "existing", settings: null }]);
  const first = await initializeWorkspace({ prisma });
  const second = await initializeWorkspace({ prisma });
  assert.equal(first.id, "existing");
  assert.deepEqual(first, second);
  assert.equal(prisma.calls.creates, 0);
  assert.equal(prisma.calls.settingsCreates, 1);
});

test("multiple existing workspaces are left untouched", async () => {
  const prisma = createMockPrisma([{ id: "one" }, { id: "two" }]);
  await assert.rejects(initializeWorkspace({ prisma }), /Multiple workspaces/);
  assert.equal(prisma.calls.creates, 0);
  assert.equal(prisma.calls.settingsCreates, 0);
});

test("initialization failure prevents listening and logs no raw error message", async () => {
  let appCreated = false;
  const failure = Object.assign(new Error("sensitive connection details"), {
    code: "P1001",
  });
  await assert.rejects(startServer({
    initialize: async () => { throw failure; },
    createApplication: () => { appCreated = true; },
    environment: { port: 5001, nodeEnv: "test" },
  }), failure);
  assert.equal(appCreated, false);
  assert.match(describeStartupError(failure), /P1001/);
  assert.doesNotMatch(describeStartupError(failure), /sensitive connection details/);
});
