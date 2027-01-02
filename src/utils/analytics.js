import { statusColors } from "../data/dashboardData.js";

export const statuses = Object.keys(statusColors);

export function filterAnalyticsApplications(applications, filters) {
  const { start, end, status } = filters;
  return applications.filter(
    (application) =>
      (status === "All" || application.status === status) &&
      (!start || application.applied >= start) &&
      (!end || application.applied <= end),
  );
}

export function calculateAnalytics(applications) {
  const counts = Object.fromEntries(statuses.map((status) => [status, 0]));
  const months = new Map();
  const days = new Map();

  for (const application of applications) {
    counts[application.status] += 1;
    const month = application.applied.slice(0, 7);
    months.set(month, (months.get(month) || 0) + 1);
    days.set(application.applied, (days.get(application.applied) || 0) + 1);
  }

  const total = applications.length;
  const percentage = (count) => (total ? (count / total) * 100 : 0);
  const monthLabels = [...months.keys()].sort();
  const dayLabels = [...days.keys()].sort();
  let cumulative = 0;
  const trend = dayLabels.map((day) => {
    cumulative += days.get(day);
    return cumulative;
  });

  return {
    total,
    counts,
    interviewRate: percentage(counts.Interview),
    offerRate: percentage(counts.Offer),
    distribution: statuses.map((status) => ({
      status,
      count: counts[status],
      percentage: percentage(counts[status]),
    })),
    monthly: {
      labels: monthLabels,
      values: monthLabels.map((month) => months.get(month)),
    },
    trend: { labels: dayLabels, values: trend },
  };
}

export function formatPercentage(value) {
  return `${Number(value.toFixed(1))}%`;
}
