import express from "express";
import { errorHandler, notFound } from "./middleware/errors.js";
import { createHealthRouter } from "./routes/health.js";
import { createApplicationsRouter } from "./routes/applications.js";
import { createApplicationReplacementRouter } from "./routes/application-replacement.js";
import { createApplicationImportRouter } from "./routes/application-import.js";
import { createSettingsRouter } from "./routes/settings.js";
import cors from "cors";
import { getEnvironment } from "./config/environment.js";

export function createApp({
  environment = "development", workspaceId, applicationService, settingsService, applicationImportService, applicationReplacementService,
  frontendUrl = getEnvironment().frontendUrl,
} = {}) {
  const app = express();

  const allowedOrigins = frontendUrl.split(",").map((origin) => origin.trim());

  app.use(cors({
    origin: (origin, callback) => callback(null, Boolean(origin && allowedOrigins.includes(origin))),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false,
  }));
  app.use(express.json());

  app.get("/", (_request, response) => {
    response.json({ success: true, message: "Smart Job Tracker API" });
  });

  app.use("/api", createHealthRouter(environment));
  app.use("/api/applications", createApplicationImportRouter({ workspaceId, service: applicationImportService }));
  app.use("/api/applications", createApplicationReplacementRouter({ workspaceId, service: applicationReplacementService }));
  app.use("/api/applications", createApplicationsRouter({ workspaceId, service: applicationService }));
  app.use("/api/settings", createSettingsRouter({ workspaceId, service: settingsService }));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
