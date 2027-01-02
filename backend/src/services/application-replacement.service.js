import { getPrismaClient } from "../config/prisma.js";
import { applicationStatuses } from "../utils/enums.js";

export function createApplicationReplacementService({ workspaceId, prisma } = {}) {
  return {
    async replaceBatch(records) {
      if (!workspaceId) throw new Error("Workspace is not initialized");
      const db = prisma ?? (await getPrismaClient());
      return db.$transaction(async (transaction) => {
        let resolved = records;
        if (records.some((record) => record.status === undefined)) {
          const settings = await transaction.workspaceSettings.findUnique({
            where: { workspaceId }, select: { defaultStatus: true },
          });
          const fallback = Object.values(applicationStatuses).includes(settings?.defaultStatus)
            ? settings.defaultStatus : applicationStatuses.Applied;
          resolved = records.map((record) => ({ ...record, status: record.status ?? fallback }));
        }
        const removed = await transaction.application.deleteMany({ where: { workspaceId } });
        const inserted = resolved.length
          ? await transaction.application.createMany({
            data: resolved.map((record) => ({ ...record, workspaceId })),
          })
          : { count: 0 };
        return { imported: inserted.count, replaced: removed.count };
      }, { isolationLevel: "Serializable" });
    },
  };
}
