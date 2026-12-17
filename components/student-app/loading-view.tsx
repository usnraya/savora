import styles from './app.module.css';

// Shown inside the app shell while the next page loads, so a tap always gets an instant response.
export function LoadingView() {
  return (
    <div className={styles.loading} role="status" aria-live="polite">
      <span className={styles.srOnly}>Memuat…</span>
      <div className={`${styles.skel} ${styles.skelHero}`} aria-hidden="true" />
      <div className={`${styles.skel} ${styles.skelLine}`} aria-hidden="true" />
      <div className={styles.skelGrid} aria-hidden="true">
        <div className={styles.skel} /><div className={styles.skel} /><div className={styles.skel} /><div className={styles.skel} />
      </div>
    </div>
  );
}
