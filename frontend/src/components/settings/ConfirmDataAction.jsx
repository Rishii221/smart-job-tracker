import { useEffect, useRef } from "react";
import styles from "./ConfirmDataAction.module.css";

export default function ConfirmDataAction({
  title,
  description,
  actionLabel,
  onCancel,
  onConfirm,
  busy = false,
}) {
  const dialog = useRef(null);
  const cancel = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    cancel.current?.focus();
    const element = dialog.current;
    function onKeyDown(event) {
      if (event.key === "Escape" && !busy) onCancel();
      if (event.key !== "Tab") return;
      const buttons = element.querySelectorAll("button");
      if (event.shiftKey && document.activeElement === buttons[0]) {
        event.preventDefault();
        buttons[buttons.length - 1].focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === buttons[buttons.length - 1]
      ) {
        event.preventDefault();
        buttons[0].focus();
      }
    }
    element.addEventListener("keydown", onKeyDown);
    return () => {
      element.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [onCancel, busy]);

  return (
    <div className={styles.backdrop}>
      <section
        ref={dialog}
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="data-action-title"
        aria-describedby="data-action-description"
      >
        <h2 id="data-action-title">{title}</h2>
        <p id="data-action-description">{description}</p>
        <div className={styles.actions}>
          <button type="button" ref={cancel} onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.confirm}
            onClick={onConfirm}
            disabled={busy}
          >
            {actionLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
