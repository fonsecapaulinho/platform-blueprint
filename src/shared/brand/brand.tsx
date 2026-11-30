import styles from "./brand.module.css";

export function Brand() {
  return <span className={styles.brand} role="img" aria-label="BLUEPRINT">
    <svg className={styles.mark} viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#15803d"/>
      <path fillRule="evenodd" fill="#fff" d="M14 11h12.2c5.6 0 9.1 2.9 9.1 7.3 0 2.8-1.4 4.8-3.7 5.8 3.1.9 5.2 3.5 5.2 7 0 5-3.9 7.9-9.8 7.9H14V11Zm6.2 5.3v6.1h5.3c2.3 0 3.6-1.1 3.6-3.05s-1.3-3.05-3.6-3.05h-5.3Zm0 11.1v6.3h5.9c2.5 0 3.9-1.2 3.9-3.15s-1.4-3.15-3.9-3.15h-5.9Z"/>
      <circle cx="39.5" cy="8.5" r="3" fill="#f9dc89"/>
    </svg>
    <span className={styles.wordmark} aria-hidden="true">BLUE<span className={styles.accent}>PRINT</span></span>
  </span>;
}
