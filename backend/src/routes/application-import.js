import { Router } from "express";
import { createApplicationImportController } from "../controllers/application-import.controller.js";
import { createApplicationImportService } from "../services/application-import.service.js";
import { ApiError } from "../middleware/errors.js";

export function createApplicationImportRouter({ workspaceId, service } = {}) {
  const router = Router();
  router.post("/import", (request, _response, next) => {
    if (Object.keys(request.query).length) return next(new ApiError(400, "Unsupported query parameters"));
    next();
  }, createApplicationImportController(service ?? createApplicationImportService({ workspaceId })));
  return router;
}
