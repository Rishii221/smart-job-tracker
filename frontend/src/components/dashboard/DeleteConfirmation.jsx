import { useEffect, useRef } from "react";
import styles from "./DeleteConfirmation.module.css";

export default function DeleteConfirmation({
  application,
  onCancel,
  onConfirm,
  busy = false,
  error = "",
}) {
  const cancelButton = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    cancelButton.current?.focus();
    const dialog = document.querySelector("[data-delete-dialog]");
    function onKeyDown(event) {
      if (event.key === "Escape") {
        onCancel();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = dialog.querySelectorAll("button:not([disabled])");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    dialog?.addEventListener("keydown", onKeyDown);
    return () => {
      dialog?.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onCancel]);

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-title"
        aria-describedby="delete-description"
        data-delete-dialog
      >
        <div className={styles.icon} aria-hidden="true">
          !
        </div>
        <h2 id="delete-title">Delete application?</h2>
        <p id="delete-description">
          This will remove your application to{" "}
          <strong>{application.company}</strong> for{" "}
          <strong>{application.title}</strong> from this dashboard.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          <button
            className={styles.cancel}
            type="button"
            ref={cancelButton}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className={styles.delete}
            type="button"
            onClick={onConfirm}
            disabled={busy}
          >
            Delete application
          </button>
        </div>
      </section>
    </div>
  );
}
