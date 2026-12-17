import { AppEntry, entryStyles as e } from '@/components/auth/app-entry';
import { readSession } from '@/lib/auth/session';
import { StudentShell, type StudentType } from './student-shell';
import { StudentTitle } from './student-ui';
import styles from './app.module.css';

// Account pages (sign-in methods, devices) live outside the level apps. SMP and SMA students see
// them inside their own app, with the bottom menu and a back arrow to their profile; others keep
// the sign-in style frame.
export async function AccountFrame({ title, lede, back, children }: { title: string; lede: string; back: string; children: React.ReactNode }) {
  const session = await readSession();
  const roles = session.signedIn ? session.roles : [];
  const type: StudentType | null = roles.includes('student_smp') ? 'smp' : roles.includes('student_sma') ? 'sma' : null;
  if (type) {
    return (
      <StudentShell type={type}>
        <StudentTitle title={title} back={`/${type}/app/profil`} subtitle={lede} />
        <div className={styles.studentCard}>{children}</div>
      </StudentShell>
    );
  }
  return (
    <AppEntry back={back} backLabel="Kembali" title={title} lede={lede}>
      <div className={e.card}>{children}</div>
    </AppEntry>
  );
}
