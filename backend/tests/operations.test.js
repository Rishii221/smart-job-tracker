import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { installGracefulShutdown } from "../src/utils/graceful-shutdown.js";
import { formatErrorEvent } from "../src/utils/logger.js";
import { createErrorHandler } from "../src/middleware/errors.js";

test("signals close HTTP before disconnecting Prisma and shutdown runs once", async () => {
  const signals = new EventEmitter();
  const calls = [];
  let close;
  const server = { close(callback) { calls.push("close"); close = callback; } };
  const lifecycle = installGracefulShutdown(server, {
    signals,
    disconnect: async () => { calls.push("disconnect"); },
  });
  signals.emit("SIGINT");
  signals.emit("SIGTERM");
  const pending = lifecycle.shutdown();
  assert.deepEqual(calls, ["close"]);
  close();
  await pending;
  assert.deepEqual(calls, ["close", "disconnect"]);
  assert.equal(signals.listenerCount("SIGINT"), 0);
  assert.equal(signals.listenerCount("SIGTERM"), 0);
});

test("shutdown disconnects and reports failures", async () => {
  const signals = new EventEmitter();
  const events = [];
  const lifecycle = installGracefulShutdown({
    close(callback) { callback(new Error("close failed")); },
  }, {
    signals,
    disconnect: async () => { events.push("disconnected"); },
    log: (_error, context) => events.push(context.operation),
  });
  await lifecycle.shutdown();
  assert.deepEqual(events, ["disconnected", "shutdown"]);
  assert.equal(signals.exitCode, 1);
});

test("unexpected errors log bounded context and return the standard response", () => {
  const error = Object.assign(new Error("private details"), { code: "P2002" });
  const event = formatErrorEvent(error, { method: "PATCH", route: "/api/applications/:id" });
  assert.equal(event.code, "P2002");
  assert.equal(event.category, "prisma");
  assert.equal(JSON.stringify(event).includes("private details"), false);
  const logs = [];
  const handler = createErrorHandler({ log: (_error, context) => logs.push(context) });
  let status;
  let body;
  const response = {
    status(value) { status = value; return this; },
    json(value) { body = value; },
  };
  handler(error, { method: "PATCH", baseUrl: "/api/applications", route: { path: "/:id" } }, response);
  assert.equal(status, 500);
  assert.deepEqual(body, { success: false, message: "Internal server error" });
  assert.deepEqual(logs, [{ operation: "request", method: "PATCH", route: "/api/applications/:id" }]);
});
