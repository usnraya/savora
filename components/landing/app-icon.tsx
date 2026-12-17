import { Mark } from './brand';
import styles from './landing.module.css';
import type { AppInfo } from '@/lib/landing/apps';

export function AppIcon({ app, size = 72 }: { app: AppInfo; size?: number }) {
  return (
    <span className={styles.appIcon} style={{ width: size, height: size, background: `linear-gradient(145deg, ${app.theme}, #7DB4F5)`, borderRadius: size * 0.23 }} aria-hidden="true">
      <Mark size={size * 0.62} />
    </span>
  );
}
