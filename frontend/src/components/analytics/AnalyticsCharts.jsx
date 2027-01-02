import { useMemo } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Legend,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { statusColors } from "../../data/dashboardData.js";
import { formatPercentage } from "../../utils/analytics.js";
import styles from "./AnalyticsCharts.module.css";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  Legend,
  Tooltip,
);

function axisOptions(theme) {
  const dark = theme === "dark";
  const text = dark ? "#c4cfdf" : "#465367";
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "bottom", labels: { color: text } } },
    scales: {
      x: {
        ticks: { color: text },
        grid: { color: dark ? "#39475b" : "#e7eaf0" },
      },
      y: {
        beginAtZero: true,
        ticks: { precision: 0, color: text },
        grid: { color: dark ? "#39475b" : "#e7eaf0" },
        title: { display: true, text: "Applications", color: text },
      },
    },
  };
}

export function StatusChart({ distribution, total }) {
  const data = useMemo(
    () => ({
      labels: distribution.map((item) => item.status),
      datasets: [
        {
          label: "Applications",
          data: distribution.map((item) => item.count),
          backgroundColor: distribution.map(
            (item) => statusColors[item.status],
          ),
          borderWidth: 0,
          hoverOffset: 4,
        },
      ],
    }),
    [distribution],
  );

  return (
    <section className={styles.card} aria-labelledby="status-chart-title">
      <h2 id="status-chart-title">Status distribution</h2>
      {total ? (
        <div className={styles.doughnutLayout}>
          <div className={styles.doughnut}>
            <Doughnut
              data={data}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
              }}
              role="img"
              aria-label="Application status distribution; counts and percentages are listed alongside."
            />
          </div>
          <ul className={styles.legend}>
            {distribution.map(({ status, count, percentage }) => (
              <li key={status}>
                <span
                  className={styles.dot}
                  style={{ backgroundColor: statusColors[status] }}
                  aria-hidden="true"
                />
                <span>{status}</span>
                <strong>
                  {count} · {formatPercentage(percentage)}
                </strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className={styles.empty}>No applications match these filters.</p>
      )}
    </section>
  );
}

export function ActivityChart({ title, series, kind, theme = "light" }) {
  const options = useMemo(() => axisOptions(theme), [theme]);
  const data = useMemo(
    () => ({
      labels: series.labels,
      datasets: [
        {
          label:
            kind === "bar"
              ? "Applications submitted"
              : "Cumulative applications",
          data: series.values,
          backgroundColor: "#5669e8",
          borderColor: "#5669e8",
          borderWidth: 2,
          ...(kind === "line"
            ? { tension: 0.15, fill: false }
            : { borderRadius: 5 }),
        },
      ],
    }),
    [series, kind],
  );
  const Chart = kind === "bar" ? Bar : Line;

  return (
    <section className={styles.card} aria-label={title}>
      <h2>{title}</h2>
      {series.labels.length ? (
        <>
          <div className={styles.activity}>
            <Chart
              data={data}
              options={options}
              role="img"
              aria-label={title}
            />
          </div>
          <details className={styles.dataDetails}>
            <summary>View chart data</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">{kind === "bar" ? "Month" : "Date"}</th>
                  <th scope="col">Applications</th>
                </tr>
              </thead>
              <tbody>
                {series.labels.map((label, index) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    <td>{series.values[index]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      ) : (
        <p className={styles.empty}>No activity to display.</p>
      )}
    </section>
  );
}

export function ConversionFunnel({ total, interviews, offers }) {
  const stages = [
    { label: "Total applications", count: total },
    { label: "Interviews", count: interviews },
    { label: "Offers", count: offers },
  ];
  return (
    <section className={styles.card} aria-labelledby="funnel-title">
      <h2 id="funnel-title">Conversion funnel</h2>
      <p className={styles.caption}>
        Share of all matching applications by current status.
      </p>
      <ul className={styles.funnel}>
        {stages.map(({ label, count }) => {
          const percentage = total ? (count / total) * 100 : 0;
          return (
            <li key={label}>
              <div className={styles.stageLabel}>
                <span>{label}</span>
                <strong>
                  {count} · {formatPercentage(percentage)}
                </strong>
              </div>
              <div className={styles.track} aria-hidden="true">
                <div
                  className={styles.bar}
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
