import styles from "./landing.module.css";

export function AnnouncementBar() {
  return (
    <div className={styles.announce} role="note">
      <p>Prototipe demo · Gunakan data fiktif. Jangan masukkan cerita atau informasi pribadi.</p>
    </div>
  );
}
