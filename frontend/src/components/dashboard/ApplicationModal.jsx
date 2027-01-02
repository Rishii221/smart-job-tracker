import { useEffect, useRef, useState } from "react";
import { isValidApplicationDate } from "../../data/dashboardData.js";
import { localDateKey } from "../../utils/calendarDates.js";
import styles from "./ApplicationModal.module.css";

const emptyApplication = {
  company: "",
  title: "",
  location: "",
  type: "Full-time",
  salary: "",
  applied: "",
  interviewDate: "",
  status: "Applied",
  description: "",
  url: "",
  notes: "",
};

const fields = [
  {
    name: "company",
    label: "Company name",
    required: true,
    placeholder: "e.g. Acme Inc.",
  },
  {
    name: "title",
    label: "Job title",
    required: true,
    placeholder: "e.g. Product Designer",
  },
  {
    name: "location",
    label: "Job location",
    placeholder: "City, state or remote",
  },
  {
    name: "type",
    label: "Job type",
    kind: "select",
    options: ["Full-time", "Part-time", "Contract", "Internship"],
  },
  { name: "salary", label: "Salary range", placeholder: "e.g. $120k–$150k" },
  { name: "applied", label: "Application date", kind: "date", required: true },
  { name: "interviewDate", label: "Interview date", kind: "date" },
  {
    name: "status",
    label: "Application status",
    kind: "select",
    options: ["Applied", "Interview", "Offer", "Rejected"],
  },
  {
    name: "url",
    label: "Job posting URL",
    kind: "url",
    placeholder: "https://example.com/job",
  },
  {
    name: "description",
    label: "Job description",
    kind: "textarea",
    wide: true,
    placeholder: "Add a short description of the role...",
  },
  {
    name: "notes",
    label: "Notes",
    kind: "textarea",
    wide: true,
    placeholder: "Interview details, follow-ups, or other notes...",
  },
];

function fieldValue(application, name) {
  if (!application && name === "applied") return localDateKey(new Date());
  return application?.[name] ?? emptyApplication[name] ?? "";
}

export default function ApplicationModal({
  application,
  defaultStatus = "Applied",
  onClose,
  onSave,
  busy = false,
}) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      fields.map(({ name }) => [
        name,
        !application && name === "status"
          ? defaultStatus
          : fieldValue(application, name),
      ]),
    ),
  );
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const [invalidFields, setInvalidFields] = useState([]);
  const firstInput = useRef(null);
  const titleId = "application-dialog-title";

  useEffect(() => {
    const previousFocus = document.activeElement;
    firstInput.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !submitting.current) onClose();
      if (event.key !== "Tab") return;
      const dialog = event.currentTarget;
      const focusable = dialog.querySelectorAll(
        "input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])",
      );
      if (!focusable.length) return;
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
    };
    const dialog = document.querySelector("[data-application-dialog]");
    dialog?.addEventListener("keydown", onKeyDown);
    return () => {
      dialog?.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  function updateField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    if (error) setError("");
    if (invalidFields.length) setInvalidFields([]);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || submitting.current) return;
    const fieldLabels = {
      company: "Company name",
      title: "job title",
      applied: "application date",
    };
    const missingFields = Object.keys(fieldLabels).filter(
      (name) => !values[name].trim(),
    );
    if (missingFields.length) {
      const missingLabels = missingFields.map((name) => fieldLabels[name]);
      const labelList =
        missingLabels.length === 1
          ? missingLabels[0]
          : `${missingLabels.slice(0, -1).join(", ")} and ${missingLabels.at(-1)}`;
      setInvalidFields(missingFields);
      setError(
        `${labelList} ${missingFields.length === 1 ? "is" : "are"} required.`,
      );
      return;
    }
    const invalidDates = ["applied", "interviewDate"].filter(
      (name) => values[name] && !isValidApplicationDate(values[name]),
    );
    if (invalidDates.length) {
      setInvalidFields(invalidDates);
      setError("Enter a valid application or interview date.");
      return;
    }
    if (values.url.trim()) {
      try {
        const url = new URL(values.url.trim());
        if (!["http:", "https:"].includes(url.protocol))
          throw new Error("Unsupported URL protocol");
      } catch {
        setInvalidFields(["url"]);
        setError("Enter a valid job posting URL or leave the field blank.");
        return;
      }
    }
    submitting.current = true;
    try {
      await onSave({
        ...values,
        company: values.company.trim(),
        title: values.title.trim(),
      });
    } catch (failure) {
      setError(failure.message || "Could not save the application.");
    } finally {
      submitting.current = false;
    }
  }

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting.current)
          onClose();
      }}
    >
      <section
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-application-dialog
      >
        <div className={styles.dialogHeader}>
          <div>
            <p className={styles.eyebrow}>
              {application ? "APPLICATION DETAILS" : "NEW OPPORTUNITY"}
            </p>
            <h2 id={titleId}>
              {application ? "Edit application" : "Add application"}
            </h2>
          </div>
          <button
            className={styles.closeButton}
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close application form"
          >
            ×
          </button>
        </div>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.fields}>
            {fields.map(
              (
                { name, label, kind, options, required, placeholder, wide },
                index,
              ) => (
                <label
                  className={`${styles.field} ${wide ? styles.wide : ""}`}
                  key={name}
                >
                  <span>
                    {label}
                    {required && <span className={styles.required}> *</span>}
                  </span>
                  {kind === "select" ? (
                    <select
                      name={name}
                      value={values[name]}
                      onChange={(event) =>
                        updateField(name, event.target.value)
                      }
                    >
                      {options.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : kind === "textarea" ? (
                    <textarea
                      name={name}
                      value={values[name]}
                      onChange={(event) =>
                        updateField(name, event.target.value)
                      }
                      placeholder={placeholder}
                      rows={3}
                    />
                  ) : (
                    <input
                      ref={index === 0 ? firstInput : undefined}
                      type={kind || "text"}
                      name={name}
                      value={values[name]}
                      onChange={(event) =>
                        updateField(name, event.target.value)
                      }
                      placeholder={placeholder}
                      required={required}
                      aria-required={required || undefined}
                      aria-invalid={
                        invalidFields.includes(name) ? true : undefined
                      }
                      aria-describedby={
                        invalidFields.includes(name)
                          ? "application-form-error"
                          : undefined
                      }
                    />
                  )}
                </label>
              ),
            )}
          </div>
          {error && (
            <p
              className={styles.error}
              id="application-form-error"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className={styles.formFooter}>
            <span className={styles.requiredHint}>* Required fields</span>
            <div className={styles.formActions}>
              <button
                className={styles.cancelButton}
                type="button"
                onClick={onClose}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                className={styles.saveButton}
                type="submit"
                disabled={busy}
              >
                {application ? "Save changes" : "Add application"}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
