import { formatApplicationDate } from "../../utils/applicationDate.js";
import Icon from "../ui/Icon.jsx";
import styles from "./RecentApplications.module.css";

const statusClasses = {
  Applied: "applied",
  Interview: "interviewing",
  Offer: "offer",
  Rejected: "rejected",
};

export default function RecentApplications({
  title = "My applications",
  subtitle = "Track every opportunity from application to offer",
  sectionId = "applications",
  applications,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  onAdd,
  onEdit,
  onDelete,
  filters,
  hasDateFilter = false,
}) {
  return (
    <section
      id={sectionId}
      className={styles.card}
      aria-labelledby="applications-heading"
    >
      <div className={styles.headingRow}>
        <div>
          <h2 id="applications-heading">{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button className={styles.addButton} type="button" onClick={onAdd}>
          <span aria-hidden="true">+</span> Add application
        </button>
      </div>
      <div className={styles.toolbar}>
        <label className={styles.tableSearch}>
          <Icon name="search" size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search company or job title"
            aria-label="Search applications by company or job title"
          />
        </label>
        <label className={styles.filter}>
          {/* <span>Status</span> */}
          <select
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value)}
            aria-label="Filter applications by status"
          >
            <option value="All">All statuses</option>
            <option value="Applied">Applied</option>
            <option value="Interview">Interview</option>
            <option value="Offer">Offer</option>
            <option value="Rejected">Rejected</option>
          </select>
        </label>
        <span className={styles.resultCount} aria-live="polite">
          {applications.length}{" "}
          {applications.length === 1 ? "application" : "applications"}
        </span>
      </div>
      {filters}
      {applications.length ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col">Job title</th>
                <th scope="col">Date applied</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className={styles.srOnly}>Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td data-label="Company">
                    <div className={styles.companyCell}>
                      <span
                        className={`${styles.companyLogo} ${styles[application.tone || "indigo"]}`}
                        aria-hidden="true"
                      >
                        {application.company.slice(0, 1).toUpperCase()}
                      </span>
                      <span className={styles.companyName}>
                        {application.company}
                      </span>
                    </div>
                  </td>
                  <td className={styles.titleCell} data-label="Job title">
                    {application.title}
                  </td>
                  <td className={styles.dateCell} data-label="Date applied">
                    {formatApplicationDate(application.applied)}
                  </td>
                  <td data-label="Status">
                    <span
                      className={`${styles.status} ${styles[statusClasses[application.status]]}`}
                    >
                      <i />
                      {application.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className={styles.rowActions}>
                      <button
                        type="button"
                        onClick={() => onEdit(application)}
                        aria-label={`Edit ${application.company}, ${application.title}`}
                      >
                        <Icon name="edit" size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(application)}
                        aria-label={`Delete ${application.company}, ${application.title}`}
                      >
                        <Icon name="trash" size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            <Icon name="search" size={19} />
          </div>
          <h3>No applications found</h3>
          <p>
            {search || statusFilter !== "All" || hasDateFilter
              ? hasDateFilter
                ? "Try adjusting your search or filters."
                : "Try adjusting your search or status filter."
              : "Add your first application to start tracking your job search."}
          </p>
          {!search && statusFilter === "All" && !hasDateFilter && (
            <button type="button" onClick={onAdd}>
              Add an application
            </button>
          )}
        </div>
      )}
    </section>
  );
}
