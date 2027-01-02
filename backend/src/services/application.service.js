import { randomUUID } from "node:crypto";
import { getPrismaClient } from "../config/prisma.js";
import { ApiError } from "../middleware/errors.js";
import { applicationStatuses } from "../utils/enums.js";

export function createApplicationService({ workspaceId, prisma } = {}) {
  async function client() {
    if (!workspaceId) throw new Error("Workspace is not initialized");
    return prisma ?? (await getPrismaClient());
  }

  function key(id) {
    return { workspaceId_id: { workspaceId, id } };
  }

  async function change(operation) {
    try {
      return await operation();
    } catch (error) {
      if (error.code === "P2025") throw new ApiError(404, "Application not found");
      throw error;
    }
  }

  return {
    async list({ search = "", status, fromDate, toDate, sortBy = "applied", order = "desc" } = {}) {
      const db = await client();
      const where = { workspaceId };
      if (search) {
        // PostgreSQL LIKE treats these characters as patterns. Search for them literally.
        const literal = search.replace(/[\\%_]/g, "\\$&");
        where.OR = [
          { company: { contains: literal, mode: "insensitive" } },
          { title: { contains: literal, mode: "insensitive" } },
        ];
      }
      if (status !== undefined) where.status = status;
      if (fromDate || toDate) {
        where.applied = {};
        if (fromDate) where.applied.gte = fromDate;
        if (toDate) where.applied.lte = toDate;
      }
      return db.application.findMany({ where, orderBy: [{ [sortBy]: order }, { id: "asc" }] });
    },
    async get(id) {
      const db = await client();
      const row = await db.application.findUnique({ where: key(id) });
      if (!row) throw new ApiError(404, "Application not found");
      return row;
    },
    async create(data) {
      const db = await client();
      let status = data.status;
      if (status === undefined) {
        const settings = await db.workspaceSettings.findUnique({
          where: { workspaceId },
          select: { defaultStatus: true },
        });
        status = Object.values(applicationStatuses).includes(settings?.defaultStatus)
          ? settings.defaultStatus
          : applicationStatuses.Applied;
      }
      return db.application.create({ data: { ...data, status, id: randomUUID(), workspaceId } });
    },
    async update(id, data) {
      const db = await client();
      return change(() => db.application.update({ where: key(id), data }));
    },
    async remove(id) {
      const db = await client();
      return change(() => db.application.delete({ where: key(id) }));
    },
  };
}
