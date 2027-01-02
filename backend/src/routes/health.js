import { Router } from "express";

export function createHealthRouter(environment) {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.json({
      success: true,
      message: "Smart Job Tracker API is running",
      environment,
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
