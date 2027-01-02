import { api } from "./client.js";

export const getSettings = () => api.get("/settings");
export const updateSettings = (patch) => api.patch("/settings", patch);
