import { defineConfig } from "prisma/config";
import { getEnvironment } from "./src/config/environment.js";

const { databaseUrl } = getEnvironment();
if (!databaseUrl) throw new Error("DATABASE_URL must be configured.");

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: databaseUrl,
  },
});
