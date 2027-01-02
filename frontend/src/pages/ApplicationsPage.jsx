import { useMemo, useState } from "react";
import RecentApplications from "../components/dashboard/RecentApplications.jsx";
import { filterAndSortApplications } from "../utils/applicationList.js";
import styles from "./ApplicationsPage.module.css";

export default function ApplicationsPage({
  applications,
  onAdd,
  onEdit,
  onDelete,
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("date");
  const [direction, setDirection] = useState("desc");

  const results = useMemo(
    () =>
      filterAndSortApplications(applications, {
        search,
        status,
        dateFrom,
        dateTo,
        sortBy,
        direction,
      }),
    [applications, search, status, dateFrom, dateTo, sortBy, direction],
  );

  function clearFilters() {
    setSearch("");
    setStatus("All");
    setDateFrom("");
    setDateTo("");
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.breadcrumb}>
          Workspace <span aria-hidden="true">/</span>{" "}
          <strong>My Applications</strong>
        </div>
        <h1>My Applications</h1>
        <p>Manage and review your job applications.</p>
      </header>
      <div className={styles.content}>
        <RecentApplications
          title="Application list"
          subtitle="Search, filter and sort your applications"
          sectionId="application-list"
          applications={results}
          search={search}
          onSearchChange={setSearch}
          statusFilter={status}
          onStatusChange={setStatus}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
          hasDateFilter={Boolean(dateFrom || dateTo)}
          filters={
            <div className={styles.filters}>
              <label>
                Applied from
                <input
                  type="date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(event) => setDateFrom(event.target.value)}
                />
              </label>
              <label>
                Applied to
                <input
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(event) => setDateTo(event.target.value)}
                />
              </label>
              <label>
                Sort by
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                >
                  <option value="date">Application date</option>
                  <option value="company">Company</option>
                  <option value="status">Status</option>
                </select>
              </label>
              <label>
                Order
                <select
                  value={direction}
                  onChange={(event) => setDirection(event.target.value)}
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </label>
              {(search || status !== "All" || dateFrom || dateTo) && (
                <button type="button" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          }
        />
      </div>
    </>
  );
}
