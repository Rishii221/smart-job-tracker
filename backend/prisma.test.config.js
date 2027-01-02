import { defineConfig } from "prisma/config";
import { getTestDatabaseUrl, verifyTestDatabase } from "./scripts/database-target.js";

await verifyTestDatabase();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: getTestDatabaseUrl() },
});
