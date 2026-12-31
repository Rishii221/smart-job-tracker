import { useCallback, useMemo, useState } from "react";
import useLocalStorage from "../hooks/useLocalStorage.js";
import {
  APPLICATIONS_STORAGE_KEY,
  initialApplications,
  isValidApplicationList,
  statusColors,
} from "../data/dashboardData.js";
import Icon from "../components/ui/Icon.jsx";
import Sidebar from "../components/layout/Sidebar.jsx";
import ApplicationModal from "../components/dashboard/ApplicationModal.jsx";
import DeleteConfirmation from "../components/dashboard/DeleteConfirmation.jsx";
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

function DashboardHeader({ search, onSearchChange, onAdd }) {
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
          <Icon name="search" size={16} />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search applications..."
            aria-label="Search applications by company or job title"
          />
          <kbd>⌘ K</kbd>
        </label>
        <button
          className={styles.notification}
          type="button"
          aria-label="Notifications, 2 unread"
        >
          <Icon name="bell" size={18} />
          <span className={styles.notificationDot} />
        </button>
        <button
          className={styles.profile}
          type="button"
          aria-label="Open Jordan Lee profile menu"
        >
          <span className={styles.avatar}>JL</span>
          <span className={styles.profileText}>
            <strong>Jordan Lee</strong>
            <small>Job seeker</small>
          </span>
          <Icon name="chevron" size={14} />
        </button>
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

export default function Dashboard() {
  const [applications, setApplications, storageStatus] = useLocalStorage(
    APPLICATIONS_STORAGE_KEY,
    initialApplications,
    {
      validate: isValidApplicationList,
      invalidValue: [],
    },
  );
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [editingApplication, setEditingApplication] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletingApplication, setDeletingApplication] = useState(null);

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

  function openNewApplication() {
    setEditingApplication(null);
    setIsFormOpen(true);
  }

  function openEditApplication(application) {
    setEditingApplication(application);
    setIsFormOpen(true);
  }

  const closeApplicationForm = useCallback(() => {
    setIsFormOpen(false);
    setEditingApplication(null);
  }, []);

  function saveApplication(values) {
    if (editingApplication) {
      setApplications((current) =>
        current.map((application) =>
          application.id === editingApplication.id
            ? { ...application, ...values }
            : application,
        ),
      );
    } else {
      const id =
        globalThis.crypto?.randomUUID?.() || `application-${Date.now()}`;
      setApplications((current) => [
        { ...values, id, tone: "indigo" },
        ...current,
      ]);
    }
    closeApplicationForm();
  }

  function confirmDelete() {
    setApplications((current) =>
      current.filter(
        (application) => application.id !== deletingApplication.id,
      ),
    );
    setDeletingApplication(null);
  }

  return (
    <div className={styles.layout}>
      <Sidebar />
      <main id="dashboard" className={styles.main}>
        <DashboardHeader
          search={search}
          onSearchChange={setSearch}
          onAdd={openNewApplication}
        />
        {storageStatus !== "ready" && (
          <div className={styles.storageWarning} role="alert">
            {storageStatus === "invalid-data"
              ? "Saved application data is invalid. Your original browser data has been preserved; changes in this session will not be saved until it is repaired."
              : "Browser storage is unavailable. Changes in this session may not be saved."}
          </div>
        )}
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
              <span className={styles.period}>
                All time <Icon name="chevron" size={13} />
              </span>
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
            onAdd={openNewApplication}
            onEdit={openEditApplication}
            onDelete={setDeletingApplication}
          />
        </div>
      </main>
      {isFormOpen && (
        <ApplicationModal
          application={editingApplication}
          onClose={closeApplicationForm}
          onSave={saveApplication}
        />
      )}
      {deletingApplication && (
        <DeleteConfirmation
          application={deletingApplication}
          onCancel={() => setDeletingApplication(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
