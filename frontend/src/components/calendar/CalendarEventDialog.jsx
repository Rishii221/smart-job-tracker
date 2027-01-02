import { useEffect, useRef } from "react";
import { formatApplicationDate } from "../../utils/applicationDate.js";
import styles from "./CalendarEventDialog.module.css";

export default function CalendarEventDialog({ event, onClose }) {
  const closeButton = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButton.current?.focus();
    return () => previousFocus?.focus?.();
  }, []);

  const { application } = event;
  return (
    <div
      className={styles.backdrop}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calendar-event-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Tab") {
            e.preventDefault();
            closeButton.current?.focus();
          }
        }}
      >
        <div className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{event.type} event</p>
            <h2 id="calendar-event-title">{application.company}</h2>
          </div>
          <button
            type="button"
            ref={closeButton}
            onClick={onClose}
            aria-label="Close event details"
          >
            ×
          </button>
        </div>
        <p className={styles.jobTitle}>{application.title}</p>
        <dl className={styles.details}>
          <div>
            <dt>Status</dt>
            <dd>{application.status}</dd>
          </div>
          <div>
            <dt>Application date</dt>
            <dd>{formatApplicationDate(application.applied)}</dd>
          </div>
          {application.interviewDate && (
            <div>
              <dt>Interview date</dt>
              <dd>{formatApplicationDate(application.interviewDate)}</dd>
            </div>
          )}
          <div>
            <dt>Location</dt>
            <dd>{application.location || "Not specified"}</dd>
          </div>
          <div>
            <dt>Job type</dt>
            <dd>{application.type}</dd>
          </div>
          {application.salary && (
            <div>
              <dt>Salary range</dt>
              <dd>{application.salary}</dd>
            </div>
          )}
          {application.url && (
            <div>
              <dt>Posting URL</dt>
              <dd>{application.url}</dd>
            </div>
          )}
          {application.description && (
            <div>
              <dt>Description</dt>
              <dd>{application.description}</dd>
            </div>
          )}
          {application.notes && (
            <div>
              <dt>Notes</dt>
              <dd>{application.notes}</dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
