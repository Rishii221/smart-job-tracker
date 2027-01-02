import { getPrismaClient } from "../config/prisma.js";

export async function initializeWorkspace({ prisma } = {}) {
  const client = prisma ?? (await getPrismaClient());

  return client.$transaction(
    async (transaction) => {
      // A fixed application lock serializes initialization across server processes.
      // It is released automatically when this transaction ends.
      await transaction.$queryRaw`
        SELECT 1 AS locked FROM pg_advisory_xact_lock(1397379668, 1)
      `;

      const workspaces = await transaction.workspace.findMany({
        take: 2,
        include: { settings: true },
      });

      if (workspaces.length > 1) {
        throw Object.assign(
          new Error("Multiple workspaces exist; initialization was stopped."),
          { code: "WORKSPACE_AMBIGUOUS" },
        );
      }

      const existing = workspaces[0];
      if (existing) {
        if (existing.settings) return existing;

        const settings = await transaction.workspaceSettings.create({
          data: { workspaceId: existing.id },
        });
        return { ...existing, settings };
      }

      return transaction.workspace.create({
        data: { settings: { create: {} } },
        include: { settings: true },
      });
    },
    { isolationLevel: "ReadCommitted", maxWait: 10000, timeout: 15000 },
  );
}
