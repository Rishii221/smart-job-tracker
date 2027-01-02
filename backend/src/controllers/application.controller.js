import { validateApplication, serializeApplication } from "../validators/application.js";
import { validateApplicationQuery } from "../validators/applicationQuery.js";

export function createApplicationController(service) {
  return {
    async list(request, response) {
      const rows = await service.list(validateApplicationQuery(request.query));
      response.json({ success: true, applications: rows.map(serializeApplication) });
    },
    async get(request, response) {
      const row = await service.get(request.params.id);
      response.json({ success: true, application: serializeApplication(row) });
    },
    async create(request, response) {
      const row = await service.create(validateApplication(request.body));
      response.status(201).json({ success: true, application: serializeApplication(row) });
    },
    async update(request, response) {
      const row = await service.update(request.params.id, validateApplication(request.body, { partial: true }));
      response.json({ success: true, application: serializeApplication(row) });
    },
    async remove(request, response) {
      await service.remove(request.params.id);
      response.json({ success: true, message: "Application deleted" });
    },
  };
}
