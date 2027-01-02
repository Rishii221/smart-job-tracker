import { getPrismaClient } from "../config/prisma.js";
import { ApiError } from "../middleware/errors.js";

export function createSettingsService({ workspaceId, prisma } = {}) {
  async function client() {
    if (!workspaceId) throw new Error("Workspace is not initialized");
    return prisma ?? (await getPrismaClient());
  }

  return {
    async get() {
      const db = await client();
      const settings = await db.workspaceSettings.findUnique({ where: { workspaceId } });
      if (!settings) throw new ApiError(404, "Workspace settings not found");
      return settings;
    },
    async update(data) {
      const db = await client();
      try {
        return await db.workspaceSettings.update({ where: { workspaceId }, data });
      } catch (error) {
        if (error.code === "P2025") throw new ApiError(404, "Workspace settings not found");
        throw error;
      }
    },
  };
}
