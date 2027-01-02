import { Router } from "express";
import { createApplicationController } from "../controllers/application.controller.js";
import { ApiError } from "../middleware/errors.js";
import { createApplicationService } from "../services/application.service.js";

export function createApplicationsRouter({ workspaceId, service } = {}) {
  const router = Router();
  const controller = createApplicationController(service ?? createApplicationService({ workspaceId }));

  router.get("/", controller.list);
  router.use((request, _response, next) => {
    if (Object.keys(request.query).length) return next(new ApiError(400, "Unsupported query parameters"));
    next();
  });
  router.get("/:id", controller.get);
  router.post("/", controller.create);
  router.patch("/:id", controller.update);
  router.delete("/:id", controller.remove);
  return router;
}
