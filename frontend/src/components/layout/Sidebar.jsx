import Icon from "../ui/Icon.jsx";
import styles from "./Sidebar.module.css";

const navigation = [
  {
    label: "Dashboard",
    icon: "dashboard",
    href: "#dashboard",
    page: "dashboard",
  },
  {
    label: "My Applications",
    icon: "briefcase",
    href: "#applications",
    page: "applications",
  },
  { label: "Calendar", icon: "calendar", href: "#calendar", page: "calendar" },
  { label: "Analytics", icon: "chart", href: "#analytics", page: "analytics" },
  { label: "Settings", icon: "settings", href: "#settings", page: "settings" },
];

export default function Sidebar({ page }) {
  return (
    <aside className={styles.sidebar} aria-label="Sidebar">
      <a
        className={styles.brand}
        href="#dashboard"
        aria-label="SmartJob dashboard"
      >
        <span className={styles.brandMark}>
          <Icon name="briefcase" size={18} strokeWidth={2} />
        </span>
        <span className={styles.brandName}>
          Smart<span>Job</span>
        </span>
      </a>
      <div className={styles.sectionLabel}>WORKSPACE</div>
      <nav className={styles.nav} aria-label="Main navigation">
        {navigation.map(({ label, icon, href, page: target }) => (
          <a
            key={label}
            className={`${styles.navItem} ${page === target ? styles.active : ""}`}
            href={href}
            aria-current={page === target ? "page" : undefined}
            aria-label={label}
            title={label}
          >
            <Icon name={icon} size={18} />
            <span>{label}</span>
          </a>
        ))}
      </nav>
      <div className={styles.sidebarBottom}>
        <div className={styles.planCard}>
          <div className={styles.planIcon}>
            <Icon name="sparkle" size={17} />
          </div>
          <strong>Keep your search focused</strong>
          <span>Small steps add up. You’re doing great.</span>
        </div>
        <div className={styles.sidebarFooter}>© 2026 SmartJob</div>
      </div>
    </aside>
  );
}
