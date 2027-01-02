import { validateReplacementBatch } from "../validators/application-import.js";

export function createApplicationReplacementController(service) {
  return async function replaceBatch(request, response) {
    const result = await service.replaceBatch(validateReplacementBatch(request.body));
    response.json({ success: true, ...result });
  };
}
