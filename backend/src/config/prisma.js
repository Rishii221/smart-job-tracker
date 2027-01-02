import { getEnvironment } from "./environment.js";
import { PrismaPg } from "@prisma/adapter-pg";

let clientPromise;

export async function getPrismaClient() {
  const { databaseUrl } = getEnvironment();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be configured before using Prisma.");
  }

  if (!clientPromise) {
    clientPromise = import("@prisma/client")
      .then(({ PrismaClient }) => {
        const adapter = new PrismaPg({
          connectionString: databaseUrl,
        });
        return new PrismaClient({ adapter });
      })
      .catch((error) => {
        clientPromise = undefined;
        throw error;
      });
  }

  return clientPromise;
}

export async function disconnectPrisma() {
  if (!clientPromise) return;
  const client = await clientPromise;
  await client.$disconnect();
  clientPromise = undefined;
}
