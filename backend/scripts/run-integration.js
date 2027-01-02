import { spawnSync } from "node:child_process";
import { getEnvironment } from "../src/config/environment.js";
import { getTestDatabaseUrl, verifyTestDatabase } from "./database-target.js";

function redact(output = "") {
  let result = output;
  for (const url of [getTestDatabaseUrl(), getEnvironment().databaseUrl]) {
    if (!url) continue;
    result = result.split(url).join("[redacted]");
    try {
      const password = new URL(url).password;
      for (const value of [password, decodeURIComponent(password)]) {
        if (value) result = result.split(value).join("[redacted]");
      }
    } catch {}
  }
  return result.replace(/postgres(?:ql)?:\/\/[^\s"']+/gi, "[redacted]");
}

try {
  await verifyTestDatabase();
  const environment = {
    ...process.env,
    DATABASE_URL: "",
    NODE_ENV: "test",
    INTEGRATION_TEST_RUN: "1",
  };
  const commands = [
    ["Prisma migration deploy", "./node_modules/.bin/prisma", ["migrate", "deploy", "--config", "prisma.test.config.js"]],
    ["Prisma migration status", "./node_modules/.bin/prisma", ["migrate", "status", "--config", "prisma.test.config.js"]],
    ["PostgreSQL integration tests", process.execPath, ["--test", "integration/postgres.integration.js"]],
  ];
  for (const [label, command, args] of commands) {
    await verifyTestDatabase();
    const result = spawnSync(command, args, { env: environment, encoding: "utf8" });
    if (result.status !== 0) {
      console.error(label + " failed.");
      console.error(redact((result.stdout ?? "") + (result.stderr ?? "")));
      process.exitCode = 1;
      break;
    }
    console.log(label + " passed.");
    if (label === "PostgreSQL integration tests") process.stdout.write(redact(result.stdout));
  }
} catch {
  console.error("Test database verification failed. No further steps were run.");
  process.exitCode = 1;
}
