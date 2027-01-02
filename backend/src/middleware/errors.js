import { logUnexpectedError } from "../utils/logger.js";

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFound(_request, response) {
  response.status(404).json({ success: false, message: "Route not found" });
}

export function createErrorHandler({ log = logUnexpectedError } = {}) {
  return function errorHandler(error, request, response, next) {
    if (response.headersSent) return next(error);
    if (error instanceof ApiError) {
      return response.status(error.status).json({
        success: false, message: error.message, ...(error.details ? { details: error.details } : {}),
      });
    }
    if (error?.type === "entity.parse.failed") {
      return response.status(400).json({ success: false, message: "Invalid JSON body" });
    }
    if (error?.type === "entity.too.large") {
      return response.status(400).json({ success: false, message: "Request body is too large" });
    }
    const path = request.originalUrl?.split("?")[0];
    const route = path && /^\/api\/applications\/[^/]+\/?$/.test(path)
      ? "/api/applications/:id"
      : request.route?.path
        ? (request.baseUrl || "") + (request.route.path === "/" ? "" : request.route.path)
        : undefined;
    log(error, { operation: "request", method: request.method, route });
    return response.status(500).json({ success: false, message: "Internal server error" });
  };
}

export const errorHandler = createErrorHandler();
