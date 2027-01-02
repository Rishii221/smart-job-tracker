import { api } from "./client.js";

const applicationPath = (id) => "/applications/" + encodeURIComponent(id);

export function getApplications(filters = {}, options) {
  const params = new URLSearchParams();
  for (const key of [
    "search",
    "status",
    "fromDate",
    "toDate",
    "sortBy",
    "order",
  ]) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== "")
      params.set(key, value);
  }
  const query = params.toString();
  return api.get("/applications" + (query ? "?" + query : ""), options);
}

export const getApplication = (id, options) =>
  api.get(applicationPath(id), options);
export const createApplication = (data) => api.post("/applications", data);
export const updateApplication = (id, data) =>
  api.patch(applicationPath(id), data);
export const deleteApplication = (id) => api.delete(applicationPath(id));
export const importApplications = (applications) =>
  api.post("/applications/import", { applications });
export const replaceApplications = (applications) =>
  api.put("/applications/replace", { applications });
