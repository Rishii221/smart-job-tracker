import { getEnvironment } from "../src/config/environment.js";
import pg from "pg";

const expectedDatabase = "smart_job_tracker_test";

export function getTestDatabaseUrl() {
  const raw = getEnvironment().testDatabaseUrl;
  if (!raw) throw new Error("TEST_DATABASE_URL is required.");
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("TEST_DATABASE_URL is invalid.");
  }
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    url.pathname !== "/" + expectedDatabase ||
    [...url.searchParams.keys()].some((key) => !["schema", "sslmode"].includes(key)) ||
    (url.searchParams.has("schema") && url.searchParams.get("schema") !== "public")
  ) {
    throw new Error("TEST_DATABASE_URL must target smart_job_tracker_test in the public schema.");
  }
  return raw;
}

export async function verifyTestDatabase() {
  const client = new pg.Client({
    connectionString: getTestDatabaseUrl(),
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    const result = await client.query("SELECT current_database() AS database");
    if (result.rows[0]?.database !== expectedDatabase) {
      throw new Error("Connected database is not the dedicated test database.");
    }
  } finally {
    await client.end().catch(() => {});
  }
}
