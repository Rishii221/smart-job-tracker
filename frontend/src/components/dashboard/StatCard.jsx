import Icon from "../ui/Icon.jsx";
import styles from "./StatCard.module.css";

export default function StatCard({ label, value, change, icon, tone }) {
  return (
    <article className={styles.card}>
      <div className={styles.topline}>
        <span className={styles.label}>{label}</span>
        <span className={`${styles.icon} ${styles[tone]}`}>
          <Icon name={icon} size={17} />
        </span>
      </div>
      <div className={styles.value}>{value}</div>
      <div className={styles.change}>{change}</div>
    </article>
  );
}
