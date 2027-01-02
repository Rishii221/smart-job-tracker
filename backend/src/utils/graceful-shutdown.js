import { disconnectPrisma } from "../config/prisma.js";
import { logUnexpectedError } from "./logger.js";

export function installGracefulShutdown(server, {
  disconnect = disconnectPrisma,
  signals = process,
  log = logUnexpectedError,
} = {}) {
  let shutdownPromise;

  function dispose() {
    signals.off("SIGINT", onSignal);
    signals.off("SIGTERM", onSignal);
  }

  function shutdown() {
    if (!shutdownPromise) {
      shutdownPromise = (async () => {
        try {
          try {
            await new Promise((resolve, reject) => {
              server.close((error) => error ? reject(error) : resolve());
            });
          } finally {
            await disconnect();
          }
        } catch (error) {
          log(error, { operation: "shutdown" });
          signals.exitCode = 1;
        } finally {
          dispose();
        }
      })();
    }
    return shutdownPromise;
  }

  function onSignal() {
    void shutdown();
  }

  signals.on("SIGINT", onSignal);
  signals.on("SIGTERM", onSignal);
  return { shutdown, dispose };
}
