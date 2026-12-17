import { BottomNav } from '@/components/student-app/bottom-nav';
import { UnreadProvider } from '@/components/student-app/unread';
import styles from '@/components/student-app/app.module.css';
import { requireStudent } from '@/lib/auth/student-gate';
import { loadPlan } from '@/lib/learning/server';

export const dynamic = 'force-dynamic';

// Every request re-checks the trusted role; the data pages below also rely on database functions.
export default async function SdAppLayout({ children }: { children: React.ReactNode }) {
  await requireStudent('sd');
  // Text size and layout follow the grade band; the grade comes from the database.
  const { band } = await loadPlan();
  return (
    <UnreadProvider>
      <div className={styles.stage}>
        <div className={styles.phone} data-band={band}>
          <div className={styles.scroll}>
            <a className={styles.skip} href="#konten">Lewati ke konten</a>
            <main id="konten" tabIndex={-1}>{children}</main>
          </div>
          <BottomNav />
        </div>
      </div>
    </UnreadProvider>
  );
}
