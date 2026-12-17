import { AnnouncementBar } from "./announcement-bar";
import { LandingFooter } from "./landing-footer";
import { LandingNavbar } from "./landing-navbar";
import styles from "./landing.module.css";

// Shared chrome for the landing page and its public companion pages (/jelajah, /mulai, /kebijakan).
export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#konten">Lewati ke konten</a>
      <AnnouncementBar />
      <LandingNavbar />
      <main id="konten" tabIndex={-1}>{children}</main>
      <LandingFooter />
    </div>
  );
}
