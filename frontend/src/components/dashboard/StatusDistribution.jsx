import styles from "./StatusDistribution.module.css";

export default function StatusDistribution({ items }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  let offset = 0;
  const segments = items.map((item) => {
    const start = offset;
    offset += total ? (item.count / total) * 100 : 0;
    return `${item.color} ${start}% ${offset}%`;
  });

  return (
    <section className={styles.card} aria-labelledby="distribution-heading">
      <div className={styles.headingRow}>
        <div>
          <h2 id="distribution-heading">Application status</h2>
          <p>How your applications are progressing</p>
        </div>
        <a
          className={styles.moreButton}
          href="#analytics"
          aria-label="View application analytics"
        >
          View analytics
        </a>
      </div>
      <div className={styles.content}>
        <div
          className={styles.chart}
          style={{
            "--segments": total
              ? `conic-gradient(${segments.join(", ")})`
              : "conic-gradient(#e8ebf1 0% 100%)",
          }}
          role="img"
          aria-label={`Status distribution across ${total} applications`}
        >
          <div className={styles.chartCenter}>
            <strong>{total}</strong>
            <span>applications</span>
          </div>
        </div>
        <ul className={styles.legend}>
          {items.map((item) => (
            <li key={item.label}>
              <span className={styles.legendLabel}>
                <i style={{ backgroundColor: item.color }} />
                {item.label}
              </span>
              <span className={styles.legendValue}>
                {item.count}
                <small>
                  {total ? Math.round((item.count / total) * 100) : 0}%
                </small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
