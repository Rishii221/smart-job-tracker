import { validateImportBatch } from "../validators/application-import.js";

export function createApplicationImportController(service) {
  return async function importBatch(request, response) {
    const result = await service.importBatch(validateImportBatch(request.body));
    response.json({ success: true, ...result });
  };
}
