import { useEffect, useRef } from "react";
import styles from "./MigrationDialog.module.css";

export default function MigrationDialog({ migration }) {
  const {
    phase,
    preview,
    error,
    choice,
    refresh,
    confirm,
    dismiss,
    selectChoice,
  } = migration;
  const dialog = useRef(null);
  const busy = ["loading", "importing", "verifying"].includes(phase);
  const blocked =
    !!preview &&
    !!(
      preview.invalid.length ||
      preview.conflicts.length ||
      preview.problems.length
    );

  const visible = !["idle", "checking"].includes(phase);

  useEffect(() => {
    if (!visible) return;
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => previous?.focus?.();
  }, [visible]);

  if (!visible) return null;

  function onKeyDown(event) {
    if (event.key === "Escape" && !busy) dismiss();
    if (event.key !== "Tab") return;
    const elements = dialog.current.querySelectorAll(
      "button:not([disabled]), input:not([disabled])",
    );
    if (!elements.length) {
      event.preventDefault();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        document.activeElement === dialog.current)
    ) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div className={styles.backdrop}>
      <section
        ref={dialog}
        tabIndex={-1}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="migration-title"
        onKeyDown={onKeyDown}
      >
        <h2 id="migration-title">Migrate browser data</h2>
        <p>
          Your original browser data will remain intact. Review the preview
          before making changes to the server.
        </p>
        {busy && (
          <p role="status">
            {phase === "loading"
              ? "Loading migration preview…"
              : phase === "importing"
                ? "Importing…"
                : "Verifying imported data…"}
          </p>
        )}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        {phase === "success" ? (
          <>
            <p role="status">Migration verified successfully.</p>
            <button type="button" onClick={dismiss}>
              Done
            </button>
          </>
        ) : (
          <>
            {preview && !busy && (
              <>
                <dl className={styles.counts}>
                  <dt>Local applications</dt>
                  <dd>{preview.localCount}</dd>
                  <dt>Backend applications</dt>
                  <dd>{preview.backendCount}</dd>
                  <dt>Ready to import</dt>
                  <dd>{preview.ready.length}</dd>
                  <dt>Identical records</dt>
                  <dd>{preview.identical.length}</dd>
                  <dt>Conflicting records</dt>
                  <dd>{preview.conflicts.length}</dd>
                  <dt>Invalid records</dt>
                  <dd>{preview.invalid.length}</dd>
                  <dt>Excluded demo records</dt>
                  <dd>{preview.demos}</dd>
                </dl>
                {preview.invalid.length > 0 && (
                  <ul>
                    {preview.invalid.map((issue) => (
                      <li key={issue.index}>
                        Record {issue.index + 1}: {issue.message}
                      </li>
                    ))}
                  </ul>
                )}
                {preview.conflicts.length > 0 && (
                  <p>
                    Conflicting IDs:{" "}
                    {preview.conflicts.map((row) => row.id).join(", ")}. Resolve
                    these before importing.
                  </p>
                )}
                {preview.problems.map((problem) => (
                  <p key={problem} className={styles.error}>
                    {problem}
                  </p>
                ))}
                <p>
                  Settings:{" "}
                  {preview.settingsConflict
                    ? "Local and server settings differ."
                    : preview.settings
                      ? "Already matches the server."
                      : "No saved settings to migrate."}
                </p>
                {preview.settingsConflict && (
                  <fieldset>
                    <legend>Choose which settings to keep</legend>
                    <p>
                      Local: {preview.settings.profile.name},{" "}
                      {preview.settings.profile.email || "no email"},{" "}
                      {preview.settings.theme}, {preview.settings.defaultStatus}
                    </p>
                    <p>
                      Server: {preview.backendSettings.profile.name},{" "}
                      {preview.backendSettings.profile.email || "no email"},{" "}
                      {preview.backendSettings.theme},{" "}
                      {preview.backendSettings.defaultStatus}
                    </p>
                    {["backend", "local"].map((value) => (
                      <label key={value}>
                        <input
                          type="radio"
                          name="migration-settings"
                          checked={choice === value}
                          onChange={() => selectChoice(value)}
                        />
                        {value === "backend"
                          ? "Keep server settings"
                          : "Use local settings"}
                      </label>
                    ))}
                  </fieldset>
                )}
              </>
            )}
            <div className={styles.actions}>
              <button type="button" onClick={dismiss} disabled={busy}>
                Not now
              </button>
              {phase === "error" || blocked ? (
                <button type="button" onClick={refresh}>
                  Refresh preview
                </button>
              ) : (
                preview && (
                  <button
                    type="button"
                    onClick={confirm}
                    disabled={busy || (preview.settingsConflict && !choice)}
                  >
                    Confirm migration
                  </button>
                )
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
