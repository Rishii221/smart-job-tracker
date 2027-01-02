import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import Dashboard from "./pages/Dashboard.jsx";
import ApplicationsPage from "./pages/ApplicationsPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import AnalyticsPage from "./pages/AnalyticsPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import Sidebar from "./components/layout/Sidebar.jsx";
import ApplicationModal from "./components/dashboard/ApplicationModal.jsx";
import DeleteConfirmation from "./components/dashboard/DeleteConfirmation.jsx";
import useLegacyMigration from "./hooks/useLegacyMigration.js";
import useWorkspaceData from "./hooks/useWorkspaceData.js";
import MigrationDialog from "./components/migration/MigrationDialog.jsx";
import styles from "./App.module.css";

function currentPage() {
  const page = window.location.hash.slice(1);
  return ["applications", "calendar", "analytics", "settings"].includes(page)
    ? page
    : "dashboard";
}

export default function App() {
  const migration = useLegacyMigration();
  const workspace = useWorkspaceData(migration.resolved);
  const { applications, settings, loading, error, mutation } = workspace;
  const [page, setPage] = useState(currentPage);
  const [formOpen, setFormOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [deletingApplication, setDeletingApplication] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (settings) root.dataset.theme = settings.theme;
    return () => {
      delete root.dataset.theme;
    };
  }, [settings]);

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

  async function saveApplication(values) {
    if (editingApplication)
      await workspace.update(editingApplication.id, values);
    else await workspace.create({ ...values, tone: "indigo" });
    closeForm();
  }

  async function confirmDelete() {
    setDeleteError("");
    try {
      await workspace.remove(deletingApplication.id);
      setDeletingApplication(null);
    } catch (failure) {
      setDeleteError(failure.message || "Could not delete the application.");
    }
  }

  function openDelete(application) {
    setDeleteError("");
    setDeletingApplication(application);
  }

  const pageProps = {
    applications,
    onAdd: openAdd,
    onEdit: openEdit,
    onDelete: openDelete,
  };

  if (!migration.resolved) {
    return (
      <div className={styles.app}>
        <main className={styles.main}>
          <p role="status">
            {migration.phase === "idle"
              ? "Review legacy data before continuing."
              : "Preparing workspace…"}
          </p>
          {migration.phase === "idle" && (
            <button type="button" onClick={migration.refresh}>
              Review migration
            </button>
          )}
        </main>
        <MigrationDialog migration={migration} />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className={styles.app}>
        <main className={styles.main}>
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button
                type="button"
                onClick={workspace.refresh}
                disabled={loading}
              >
                Retry loading
              </button>
            </>
          ) : (
            <p role="status">Loading workspace…</p>
          )}
        </main>
        <MigrationDialog migration={migration} />
      </div>
    );
  }

  return (
    <div className={styles.app}>
      <div className={styles.workspace}>
        <Sidebar page={page} />
        <main id={page} className={styles.main}>
          {error && (
            <div className={styles.storageWarning} role="alert">
              {error}{" "}
              <button
                type="button"
                onClick={workspace.refresh}
                disabled={loading || !!mutation}
              >
                Refresh workspace
              </button>
            </div>
          )}
          {page === "settings" ? (
            <SettingsPage
              settings={settings}
              onSettingsChange={workspace.saveSettings}
              applications={applications}
              onReplaceApplications={workspace.replace}
              busy={!!mutation}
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
      <MigrationDialog migration={migration} />
      {formOpen && (
        <ApplicationModal
          application={editingApplication}
          defaultStatus={settings.defaultStatus}
          onClose={closeForm}
          onSave={saveApplication}
          busy={!!mutation}
        />
      )}
      {deletingApplication && (
        <DeleteConfirmation
          application={deletingApplication}
          onCancel={() => {
            if (!mutation) setDeletingApplication(null);
          }}
          onConfirm={confirmDelete}
          busy={!!mutation}
          error={deleteError}
        />
      )}
    </div>
  );
}
