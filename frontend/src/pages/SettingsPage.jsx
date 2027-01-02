import { useCallback, useRef, useState } from "react";
import ConfirmDataAction from "../components/settings/ConfirmDataAction.jsx";
import { statusColors } from "../data/dashboardData.js";
import {
  createApplicationsCsv,
  createBackup,
  downloadFile,
  isValidEmail,
  parseBackup,
  readFile,
} from "../utils/settings.js";
import styles from "./SettingsPage.module.css";

export default function SettingsPage({
  settings,
  onSettingsChange,
  applications,
  onReplaceApplications,
  busy = false,
}) {
  const [name, setName] = useState(settings.profile.name);
  const [email, setEmail] = useState(settings.profile.email);
  const [message, setMessage] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [errors, setErrors] = useState({});
  const fileInput = useRef(null);
  const closeConfirmation = useCallback(() => setConfirmation(null), []);

  function notify(text, kind = "success") {
    setMessage({ text, kind });
  }

  async function saveSettings(next, success) {
    try {
      await onSettingsChange(next);
      notify(success);
    } catch (failure) {
      notify(failure.message || "Settings could not be saved.", "error");
    }
  }

  function saveProfile(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = "Enter a display name.";
    if (!isValidEmail(email.trim()))
      nextErrors.email = "Enter a valid email address.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setMessage(null);
      return;
    }
    saveSettings(
      { ...settings, profile: { name: name.trim(), email: email.trim() } },
      "Profile saved.",
    );
  }

  function exportData(kind) {
    try {
      if (kind === "json") {
        downloadFile(
          createBackup(applications),
          "smartjob-applications.json",
          "application/json",
        );
      } else {
        downloadFile(
          createApplicationsCsv(applications),
          "smartjob-applications.csv",
          "text/csv;charset=utf-8",
        );
      }
      notify(`${kind.toUpperCase()} export started.`);
    } catch {
      notify("The export could not be started.", "error");
    }
  }

  async function prepareImport(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imported = parseBackup(await readFile(file));
      setMessage(null);
      setConfirmation({ kind: "import", applications: imported });
    } catch (error) {
      notify(error.message || "The backup could not be read.", "error");
    }
  }

  async function confirmDataAction() {
    if (busy) return;
    const importing = confirmation.kind === "import";
    const next = importing ? confirmation.applications : [];
    try {
      await onReplaceApplications(next);
      setConfirmation(null);
      notify(
        importing
          ? "Applications imported successfully."
          : "All applications cleared.",
      );
    } catch (failure) {
      setConfirmation(null);
      notify(
        failure.message || "The application data could not be updated.",
        "error",
      );
    }
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.breadcrumb}>
          Workspace <span aria-hidden="true">/</span> <strong>Settings</strong>
        </div>
        <h1>Settings</h1>
        <p>Manage your profile, appearance and application data.</p>
      </header>
      <div className={styles.content}>
        {message && (
          <div
            className={`${styles.message} ${message.kind === "error" ? styles.errorMessage : ""}`}
            role={message.kind === "error" ? "alert" : "status"}
          >
            {message.text}
          </div>
        )}
        <section className={styles.card} aria-labelledby="profile-heading">
          <h2 id="profile-heading">Profile settings</h2>
          <p>Update the name shown on your dashboard and your contact email.</p>
          <form className={styles.form} onSubmit={saveProfile} noValidate>
            <div className={styles.fields}>
              <div className={styles.field}>
                <label htmlFor="profile-name">Display name</label>
                <input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "name-error" : undefined}
                />
                {errors.name && (
                  <span id="name-error" className={styles.fieldError}>
                    {errors.name}
                  </span>
                )}
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-email">Email address</label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
                {errors.email && (
                  <span id="email-error" className={styles.fieldError}>
                    {errors.email}
                  </span>
                )}
              </div>
            </div>
            <button className={styles.primary} type="submit" disabled={busy}>
              Save profile
            </button>
          </form>
        </section>
        <section className={styles.card} aria-labelledby="appearance-heading">
          <h2 id="appearance-heading">Appearance</h2>
          <p>Choose a theme for all SmartJob pages.</p>
          <fieldset className={styles.themes}>
            <legend>Theme</legend>
            {["light", "dark"].map((theme) => (
              <label key={theme}>
                <input
                  type="radio"
                  name="theme"
                  value={theme}
                  disabled={busy}
                  checked={settings.theme === theme}
                  onChange={() =>
                    saveSettings({ ...settings, theme }, "Theme saved.")
                  }
                />
                {theme === "light" ? "Light" : "Dark"}
              </label>
            ))}
          </fieldset>
        </section>
        <section className={styles.card} aria-labelledby="preferences-heading">
          <h2 id="preferences-heading">Application preferences</h2>
          <p>
            Choose the initial status for new applications. Existing records
            stay unchanged.
          </p>
          <label className={styles.preference}>
            Default application status
            <select
              disabled={busy}
              value={settings.defaultStatus}
              onChange={(event) =>
                saveSettings(
                  { ...settings, defaultStatus: event.target.value },
                  "Default status saved.",
                )
              }
            >
              {Object.keys(statusColors).map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        </section>
        <section className={styles.card} aria-labelledby="data-heading">
          <h2 id="data-heading">Data management</h2>
          <p>
            Export or restore job application records. Importing replaces the
            current application list. Profile and preferences are excluded.
          </p>
          <div className={styles.actions}>
            <button type="button" onClick={() => exportData("json")}>
              Export JSON
            </button>
            <button type="button" onClick={() => exportData("csv")}>
              Export CSV
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInput.current?.click()}
            >
              Import JSON
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              onChange={prepareImport}
              aria-label="Import JSON backup"
              hidden
            />
            <button
              type="button"
              className={styles.danger}
              disabled={busy}
              onClick={() => setConfirmation({ kind: "clear" })}
            >
              Clear all application data
            </button>
          </div>
        </section>
      </div>
      {confirmation && (
        <ConfirmDataAction
          title={
            confirmation.kind === "import"
              ? "Replace applications?"
              : "Clear all applications?"
          }
          description={
            confirmation.kind === "import"
              ? `Import ${confirmation.applications.length} application records and replace the current list?`
              : "This permanently removes all application records from the workspace. Export a backup first if needed."
          }
          actionLabel={
            confirmation.kind === "import"
              ? "Confirm import"
              : "Clear applications"
          }
          onCancel={closeConfirmation}
          onConfirm={confirmDataAction}
          busy={busy}
        />
      )}
    </>
  );
}
