import { serializeSettings, validateSettingsPatch } from "../validators/settings.js";

export function createSettingsController(service) {
  return {
    async get(_request, response) {
      response.json(serializeSettings(await service.get()));
    },
    async update(request, response) {
      const data = validateSettingsPatch(request.body);
      response.json(serializeSettings(await service.update(data)));
    },
  };
}
