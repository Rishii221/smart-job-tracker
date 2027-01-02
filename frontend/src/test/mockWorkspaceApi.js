// In-memory API fixture for existing page tests. Legacy keys are read only to seed fixtures.
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
} from "../data/dashboardData.js";
import { defaultSettings, SETTINGS_KEY } from "../utils/settings.js";

let applications;
let settings;
let nextId;
export function resetWorkspaceFixture() {
  applications = undefined;
  settings = undefined;
  nextId = 0;
}
function initialize() {
  if (applications !== undefined) return;
  const stored = localStorage.getItem(APPLICATIONS_STORAGE_KEY);
  try {
    applications =
      stored === null
        ? structuredClone(initialApplications)
        : JSON.parse(stored);
  } catch {
    applications = [];
  }
  if (!Array.isArray(applications)) applications = [];
  const preferences = localStorage.getItem(SETTINGS_KEY);
  try {
    settings =
      preferences === null
        ? structuredClone(defaultSettings)
        : JSON.parse(preferences);
  } catch {
    settings = structuredClone(defaultSettings);
  }
}
export function fixtureApplications() {
  initialize();
  return structuredClone(applications);
}
export function fixtureSettings() {
  initialize();
  return structuredClone(settings);
}

export const mockApplicationsApi = {
  async getApplications() {
    return { success: true, applications: fixtureApplications() };
  },
  async createApplication(data) {
    initialize();
    const application = {
      location: "",
      salary: "",
      interviewDate: "",
      description: "",
      url: "",
      notes: "",
      tone: "",
      ...data,
      id: "created-" + ++nextId,
    };
    applications.unshift(application);
    return { success: true, application: structuredClone(application) };
  },
  async updateApplication(id, data) {
    initialize();
    const index = applications.findIndex((row) => row.id === id);
    if (index < 0) throw new Error("Application not found");
    applications[index] = { ...applications[index], ...data };
    return { success: true, application: structuredClone(applications[index]) };
  },
  async deleteApplication(id) {
    initialize();
    applications = applications.filter((row) => row.id !== id);
    return { success: true };
  },
  async replaceApplications(rows) {
    initialize();
    const replaced = applications.length;
    applications = structuredClone(rows);
    return { success: true, imported: rows.length, replaced };
  },
};
export const mockSettingsApi = {
  async getSettings() {
    return fixtureSettings();
  },
  async updateSettings(patch) {
    initialize();
    settings = structuredClone(patch);
    return fixtureSettings();
  },
};
