import { pathToFileURL } from "node:url";
import { createApp } from "./app.js";
import { getEnvironment } from "./config/environment.js";
import { disconnectPrisma } from "./config/prisma.js";
import { initializeWorkspace } from "./services/workspace.service.js";
import { installGracefulShutdown } from "./utils/graceful-shutdown.js";

export async function startServer({
  initialize = initializeWorkspace,
  createApplication = createApp,
  environment = getEnvironment(),
} = {}) {
  const workspace = await initialize();

  const server = createApplication({ environment: environment.nodeEnv, frontendUrl: environment.frontendUrl, workspaceId: workspace.id }).listen(
    environment.port,
  );
  await new Promise((resolve, reject) => {
    const onListening = () => {
      server.off("error", onError);
      resolve();
    };
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    server.once("listening", onListening);
    server.once("error", onError);
  });
  return server;
}

export function describeStartupError(error) {
  const code = typeof error?.code === "string" && /^[A-Z0-9_]{1,24}$/.test(error.code)
    ? ` (${error.code})`
    : "";
  if (error?.code === "WORKSPACE_AMBIGUOUS") {
    return "Unable to initialize the API server. Multiple workspaces exist; resolve the ambiguity before restarting.";
  }
  if (error?.code === "EADDRINUSE") {
    return `Unable to start the API server${code}. The configured port is already in use.`;
  }
  return `Unable to initialize the API server${code}. Check PostgreSQL availability, DATABASE_URL configuration, and migration status.`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const server = await startServer();
    installGracefulShutdown(server);
    console.log(`Smart Job Tracker API listening on port ${server.address().port}`);
  } catch (error) {
    console.error(describeStartupError(error));
    await disconnectPrisma().catch(() => {});
    process.exitCode = 1;
  }
}
