import { isDeepStrictEqual } from "node:util";
import { getPrismaClient } from "../config/prisma.js";
import { ApiError } from "../middleware/errors.js";
import { applicationStatuses } from "../utils/enums.js";

function normalized(row) {
  const text = (value) => value?.trim() || null;
  return {
    company: row.company.trim(), title: row.title.trim(),
    location: text(row.location), type: row.type, salary: text(row.salary),
    applied: row.applied.toISOString().slice(0, 10),
    interviewDate: row.interviewDate?.toISOString().slice(0, 10) ?? null,
    status: row.status, description: text(row.description), url: text(row.url),
    notes: text(row.notes), tone: text(row.tone),
  };
}

export function createApplicationImportService({ workspaceId, prisma } = {}) {
  return {
    async importBatch(records) {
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
        const where = { workspaceId, id: { in: resolved.map((record) => record.id) } };
        const existing = await transaction.application.findMany({ where });
        const existingIds = new Set(existing.map((row) => row.id));
        const missing = resolved.filter((record) => !existingIds.has(record.id));
        const inserted = missing.length
          ? await transaction.application.createMany({
            data: missing.map((record) => ({ ...record, workspaceId })), skipDuplicates: true,
          }) : { count: 0 };
        const stored = await transaction.application.findMany({ where });
        const byId = new Map(stored.map((row) => [row.id, row]));
        const conflicts = [];
        let unchangedExisting = 0;
        resolved.forEach((record, index) => {
          const row = byId.get(record.id);
          if (!row || !isDeepStrictEqual(normalized(row), normalized(record))) {
            conflicts.push({ index, id: record.id });
          } else if (existingIds.has(record.id)) {
            unchangedExisting++;
          }
        });
        if (conflicts.length) {
          throw new ApiError(409, "Application IDs conflict with existing records", {
            imported: 0, unchanged: unchangedExisting, conflicting: conflicts.length, conflicts,
          });
        }
        return { imported: inserted.count, unchanged: resolved.length - inserted.count, conflicting: 0 };
      });
    },
  };
}
