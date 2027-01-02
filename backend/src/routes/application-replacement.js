import { Router } from "express";
import { createApplicationReplacementController } from "../controllers/application-replacement.controller.js";
import { createApplicationReplacementService } from "../services/application-replacement.service.js";
import { ApiError } from "../middleware/errors.js";

export function createApplicationReplacementRouter({ workspaceId, service } = {}) {
  const router = Router();
  router.put("/replace", (request, _response, next) => {
    if (Object.keys(request.query).length) return next(new ApiError(400, "Unsupported query parameters"));
    next();
  }, createApplicationReplacementController(service ?? createApplicationReplacementService({ workspaceId })));
  return router;
}
