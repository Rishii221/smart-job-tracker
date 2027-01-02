const errorNames = new Set(["Error", "TypeError", "RangeError", "SyntaxError"]);
const methods = new Set(["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS", "HEAD"]);
const routes = new Set(["/", "/api/health", "/api/applications", "/api/applications/:id", "/api/settings"]);

export function formatErrorEvent(error, { operation = "request", method, route } = {}) {
  const code = typeof error?.code === "string" && /^P\d{4}$/.test(error.code)
    ? error.code
    : undefined;
  return {
    timestamp: new Date().toISOString(),
    level: "error",
    event: "backend_error",
    operation: ["request", "shutdown"].includes(operation) ? operation : "unknown",
    ...(method ? { method: methods.has(method) ? method : "OTHER" } : {}),
    ...(route ? { route: routes.has(route) ? route : "unknown" } : {}),
    category: code ? "prisma" : errorNames.has(error?.name) ? error.name : "unexpected",
    ...(code ? { code } : {}),
  };
}

export function logUnexpectedError(error, context) {
  console.error(JSON.stringify(formatErrorEvent(error, context)));
}
