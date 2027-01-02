import { useMemo, useState } from "react";
import {
  ActivityChart,
  ConversionFunnel,
  StatusChart,
} from "../components/analytics/AnalyticsCharts.jsx";
import {
  calculateAnalytics,
  filterAnalyticsApplications,
  formatPercentage,
  statuses,
} from "../utils/analytics.js";
import styles from "./AnalyticsPage.module.css";

const emptyFilters = { start: "", end: "", status: "All" };

export default function AnalyticsPage({ applications, theme = "light" }) {
  const [filters, setFilters] = useState(emptyFilters);
  const analytics = useMemo(
    () =>
      calculateAnalytics(filterAnalyticsApplications(applications, filters)),
    [applications, filters],
  );
  const metrics = [
    ["Total applications", analytics.total],
    ["Applied applications", analytics.counts.Applied],
    ["Interview invitations", analytics.counts.Interview],
    ["Offers received", analytics.counts.Offer],
    ["Rejected applications", analytics.counts.Rejected],
    ["Interview conversion rate", formatPercentage(analytics.interviewRate)],
    ["Offer conversion rate", formatPercentage(analytics.offerRate)],
  ];

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.breadcrumb}>
          Workspace <span aria-hidden="true">/</span> <strong>Analytics</strong>
        </div>
        <h1>Analytics</h1>
        <p>Explore application activity and current outcomes.</p>
      </header>
      <div className={styles.content}>
        <section className={styles.filters} aria-label="Analytics filters">
          <label>
            From date
            <input
              type="date"
              value={filters.start}
              max={filters.end || undefined}
              onChange={(event) => updateFilter("start", event.target.value)}
            />
          </label>
          <label>
            To date
            <input
              type="date"
              value={filters.end}
              min={filters.start || undefined}
              onChange={(event) => updateFilter("end", event.target.value)}
            />
          </label>
          <label>
            Application status
            <select
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="All">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => setFilters(emptyFilters)}>
            Reset filters
          </button>
          {filters.start && filters.end && filters.start > filters.end && (
            <p className={styles.error} role="alert">
              The end date must be on or after the start date.
            </p>
          )}
        </section>
        <section aria-label="Analytics statistics" className={styles.metrics}>
          {metrics.map(([label, value]) => (
            <div className={styles.metric} key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </section>
        <p className={styles.note}>
          Rates use the current status of matching applications divided by their
          total. Status history is not tracked.
        </p>
        <div className={styles.charts}>
          <StatusChart
            distribution={analytics.distribution}
            total={analytics.total}
          />
          <ConversionFunnel
            total={analytics.total}
            interviews={analytics.counts.Interview}
            offers={analytics.counts.Offer}
          />
          <ActivityChart
            title="Monthly application activity"
            series={analytics.monthly}
            kind="bar"
            theme={theme}
          />
          <ActivityChart
            title="Application trend over time"
            series={analytics.trend}
            kind="line"
            theme={theme}
          />
        </div>
      </div>
    </>
  );
}
