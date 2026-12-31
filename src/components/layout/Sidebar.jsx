import Icon from "../ui/Icon.jsx";
import styles from "./Sidebar.module.css";

const primaryNavigation = [
  { label: "Dashboard", icon: "dashboard", href: "#dashboard", active: true },
  { label: "My Applications", icon: "briefcase", href: "#applications" },
  { label: "Calendar", icon: "calendar", href: "#calendar" },
  { label: "Analytics", icon: "chart", href: "#analytics" },
];

export default function Sidebar() {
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
        {primaryNavigation.map(({ label, icon, href, active }) => (
          <a
            className={`${styles.navItem} ${active ? styles.active : ""}`}
            href={href}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            title={label}
            key={label}
          >
            <Icon name={icon} size={18} />
            <span>{label}</span>
          </a>
        ))}
        <a
          className={`${styles.navItem} ${styles.mobileSettings}`}
          href="#settings"
          aria-label="Settings"
          title="Settings"
        >
          <Icon name="settings" size={18} />
          <span>Settings</span>
        </a>
      </nav>
      <div className={styles.sidebarBottom}>
        <a className={styles.navItem} href="#settings">
          <Icon name="settings" size={18} />
          <span>Settings</span>
        </a>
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
