import { Router } from "express";
import { createSettingsController } from "../controllers/settings.controller.js";
import { ApiError } from "../middleware/errors.js";
import { createSettingsService } from "../services/settings.service.js";

export function createSettingsRouter({ workspaceId, service } = {}) {
  const router = Router();
  const controller = createSettingsController(service ?? createSettingsService({ workspaceId }));

  router.use((request, _response, next) => {
    if (Object.keys(request.query).length) return next(new ApiError(400, "Unsupported query parameters"));
    next();
  });
  router.get("/", controller.get);
  router.patch("/", controller.update);
  return router;
}
