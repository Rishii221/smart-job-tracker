import { useEffect, useMemo, useRef, useState } from "react";
import { statusColors } from "../data/dashboardData.js";
import Icon from "../components/ui/Icon.jsx";
import RecentApplications from "../components/dashboard/RecentApplications.jsx";
import StatCard from "../components/dashboard/StatCard.jsx";
import StatusDistribution from "../components/dashboard/StatusDistribution.jsx";
import styles from "./Dashboard.module.css";

const statisticCards = [
  {
    label: "Total applications",
    icon: "briefcase",
    tone: "blue",
    detail: "opportunities tracked",
  },
  {
    label: "Interviews",
    icon: "calendar",
    tone: "violet",
    detail: "in interview stage",
  },
  {
    label: "Offers",
    icon: "sparkle",
    tone: "green",
    detail: "offers received",
  },
  {
    label: "Rejections",
    icon: "close",
    tone: "orange",
    detail: "applications closed",
  },
];

function DashboardHeader({ search, onSearchChange, onAdd, profile }) {
  const searchInput = useRef(null);
  useEffect(() => {
    function handleShortcut(event) {
      if (document.querySelector('[role="dialog"], [role="alertdialog"]'))
        return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  return (
    <header className={styles.header}>
      <div className={styles.titleBlock}>
        <div className={styles.breadcrumb}>
          <span>Workspace</span>
          <span aria-hidden="true">/</span>
          <strong>Dashboard</strong>
        </div>
        <h1>Dashboard</h1>
        <p className={styles.subtitle}>
          Here’s what’s happening with your job search.
        </p>
      </div>
      <div className={styles.headerActions}>
        <label className={styles.search}>
          <Icon name="search" size={17} />
          <input
            ref={searchInput}
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search applications..."
            aria-label="Search applications by company or job title"
          />
          <kbd>⌘ K</kbd>
        </label>
        <a
          className={styles.notification}
          href="#calendar"
          aria-label="Open calendar"
        >
          <Icon name="calendar" size={18} />
        </a>
        <a
          className={styles.profile}
          href="#settings"
          aria-label={`Edit profile for ${profile.name}`}
        >
          <span className={styles.avatar}>
            {profile.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0].toUpperCase())
              .join("")}
          </span>
          <span className={styles.profileText}>
            <strong>{profile.name}</strong>
            <small>Job seeker</small>
          </span>
          <Icon name="chevron" size={14} />
        </a>
        <button className={styles.headerAdd} type="button" onClick={onAdd}>
          <span aria-hidden="true">+</span> Add application
        </button>
      </div>
    </header>
  );
}

function countStatus(applications, status) {
  return applications.filter((application) => application.status === status)
    .length;
}

export default function Dashboard({
  applications,
  onAdd,
  onEdit,
  onDelete,
  profile,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filteredApplications = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return applications
      .filter(
        (application) =>
          statusFilter === "All" || application.status === statusFilter,
      )
      .filter(
        (application) =>
          !query ||
          `${application.company} ${application.title}`
            .toLocaleLowerCase()
            .includes(query),
      )
      .sort((a, b) => b.applied.localeCompare(a.applied));
  }, [applications, search, statusFilter]);

  const distribution = useMemo(
    () =>
      Object.entries(statusColors).map(([label, color]) => ({
        label,
        color,
        count: countStatus(applications, label),
      })),
    [applications],
  );

  const statistics = statisticCards.map((stat, index) => ({
    ...stat,
    value: [
      applications.length,
      countStatus(applications, "Interview"),
      countStatus(applications, "Offer"),
      countStatus(applications, "Rejected"),
    ][index],
    change: stat.detail,
  }));

  return (
    <>
      <DashboardHeader
        search={search}
        onSearchChange={setSearch}
        onAdd={onAdd}
        profile={profile}
      />
      <div className={styles.content}>
        <section
          className={styles.statsSection}
          aria-labelledby="stats-heading"
        >
          <div className={styles.sectionTitle}>
            <div>
              <h2 id="stats-heading">Your activity</h2>
              <p>A snapshot of your job search progress</p>
            </div>
            <span className={styles.period}>All time</span>
          </div>
          <div className={styles.statsGrid}>
            {statistics.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </section>
        <div className={styles.overviewGrid}>
          <StatusDistribution items={distribution} />
          <section className={styles.tipCard} aria-labelledby="tip-heading">
            <div className={styles.tipIcon}>
              <Icon name="sparkle" size={19} />
            </div>
            <p className={styles.tipEyebrow}>A LITTLE MOMENTUM</p>
            <h2 id="tip-heading">Every application tells a story</h2>
            <p className={styles.tipText}>
              You’re keeping {applications.length}{" "}
              {applications.length === 1 ? "opportunity" : "opportunities"}{" "}
              organized. Keep showing up for the roles you care about.
            </p>
            <a href="#applications">
              See your applications <Icon name="arrow" size={14} />
            </a>
            <div className={styles.tipDecoration} aria-hidden="true">
              ✦
            </div>
          </section>
        </div>
        <RecentApplications
          applications={filteredApplications}
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      </div>
    </>
  );
}
