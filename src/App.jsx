import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import ApplicationsPage from "./pages/ApplicationsPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import AnalyticsPage from "./pages/AnalyticsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import {
  defaultSettings,
  isValidSettings,
  SETTINGS_KEY,
} from "./utils/settings.js";
import Sidebar from "./components/layout/Sidebar.jsx";
import ApplicationModal from "./components/dashboard/ApplicationModal.jsx";
import DeleteConfirmation from "./components/dashboard/DeleteConfirmation.jsx";
import useLocalStorage from "./hooks/useLocalStorage.js";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
  isValidApplicationList,
} from "./data/dashboardData.js";
import styles from "./App.module.css";

function currentPage() {
  const page = window.location.hash.slice(1);
  return ["applications", "calendar", "analytics", "settings"].includes(page)
    ? page
    : "dashboard";
}

export default function App() {
  const [page, setPage] = useState(currentPage);
  const [applications, setApplications, storageStatus, replaceApplications] =
    useLocalStorage(APPLICATIONS_STORAGE_KEY, initialApplications, {
      validate: isValidApplicationList,
      invalidValue: [],
    });
  const [settings, , , replaceSettings] = useLocalStorage(
    SETTINGS_KEY,
    defaultSettings,
    {
      validate: isValidSettings,
      invalidValue: defaultSettings,
      persistInitial: false,
    },
  );
  const updateSettings = useCallback(
    (next) => {
      if (!isValidSettings(next)) return false;
      return replaceSettings(next);
    },
    [replaceSettings],
  );

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [settings.theme]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [deletingApplication, setDeletingApplication] = useState(null);

  useEffect(() => {
    const onHashChange = () => setPage(currentPage());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [page]);

  function openAdd() {
    setEditingApplication(null);
    setFormOpen(true);
  }

  function openEdit(application) {
    setEditingApplication(application);
    setFormOpen(true);
  }

  const closeForm = useCallback(() => {
    setFormOpen(false);
    setEditingApplication(null);
  }, []);

  function saveApplication(values) {
    if (editingApplication) {
      setApplications((current) =>
        current.map((application) =>
          application.id === editingApplication.id
            ? { ...application, ...values }
            : application,
        ),
      );
    } else {
      const id =
        globalThis.crypto?.randomUUID?.() || `application-${Date.now()}`;
      setApplications((current) => [
        { ...values, id, tone: "indigo" },
        ...current,
      ]);
    }
    closeForm();
  }

  function confirmDelete() {
    setApplications((current) =>
      current.filter(
        (application) => application.id !== deletingApplication.id,
      ),
    );
    setDeletingApplication(null);
  }

  const pageProps = {
    applications,
    onAdd: openAdd,
    onEdit: openEdit,
    onDelete: setDeletingApplication,
  };

  return (
    <div className={styles.app}>
      <div className={styles.workspace}>
        <Sidebar page={page} />
        <main id={page} className={styles.main}>
          {storageStatus !== "ready" && (
            <div className={styles.storageWarning} role="alert">
              {storageStatus === "invalid-data"
                ? "Saved application data is invalid. Your original browser data has been preserved; changes in this session will not be saved until it is repaired."
                : "Browser storage is unavailable. Changes in this session may not be saved."}
            </div>
          )}
          {page === "settings" ? (
            <SettingsPage
              settings={settings}
              onSettingsChange={updateSettings}
              applications={applications}
              onReplaceApplications={replaceApplications}
            />
          ) : page === "analytics" ? (
            <AnalyticsPage applications={applications} theme={settings.theme} />
          ) : page === "calendar" ? (
            <CalendarPage applications={applications} />
          ) : page === "applications" ? (
            <ApplicationsPage {...pageProps} />
          ) : (
            <Dashboard {...pageProps} profile={settings.profile} />
          )}
        </main>
      </div>
      {formOpen && (
        <ApplicationModal
          application={editingApplication}
          defaultStatus={settings.defaultStatus}
          onClose={closeForm}
          onSave={saveApplication}
        />
      )}
      {deletingApplication && (
        <DeleteConfirmation
          application={deletingApplication}
          onCancel={() => setDeletingApplication(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
