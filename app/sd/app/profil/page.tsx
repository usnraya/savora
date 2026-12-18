import { EyeOff, GraduationCap, KeyRound, LogOut, MessageCircleHeart, School, ShieldCheck, Trophy, UserRoundX, type LucideIcon } from 'lucide-react';
import { cookies } from 'next/headers';
import { PushToggle } from '@/components/student-app/push-toggle';
import { SchoolLinkCard } from '@/components/student-app/school-link-card';
import { pushCookie } from '@/lib/push/subscription';
import { HeroKidFace } from '@/components/student-app/hero-kid';
import { logout } from '@/app/login/actions';
import { AppHeader, Flash, XpCard } from '@/components/student-app/ui';
import { RankNameForm } from '@/components/student-app/rank-name-form';
import type { RankName } from '@/lib/learning/rank-names';
import styles from '@/components/student-app/app.module.css';
import { levelTitle } from '@/lib/learning/content';
import { loadProgress } from '@/lib/learning/server';
import { authedClient, call } from '@/lib/protection/rpc';

type Item = { Icon: LucideIcon; title: string; text: string };
type Group = { id: string; title: string; tone: 'sky' | 'mint' | 'sun'; items: Item[] };

const groups: Group[] = [
  {
    id: 'akun',
    title: 'Akunku',
    tone: 'sky',
    items: [
      { Icon: School, title: 'Tanpa data pribadi', text: 'Kamu tidak perlu mengisi nama asli, alamat, atau nomor telepon.' },
      { Icon: GraduationCap, title: 'Jenjang dan kelas', text: 'Ketuk label SD di bagian atas untuk melihat atau mengganti jenjang dan kelasmu.' },
    ],
  },
  {
    id: 'privasi',
    title: 'Privasimu',
    tone: 'mint',
    items: [
      { Icon: EyeOff, title: 'Progres untukmu', text: 'Di aplikasi ini, hanya kamu yang bisa melihat progresmu.' },
      { Icon: Trophy, title: 'Rank pakai nama samaran', text: 'Di Rank hanya terlihat nama pilihanmu, gambar hewan, dan XP. Tidak ada pesan langsung dari orang lain.' },
      { Icon: ShieldCheck, title: 'Laporan dijaga', text: 'Laporanmu hanya dibaca orang yang berwenang menanganinya.' },
    ],
  },
  {
    id: 'keamanan',
    title: 'Jaga akunmu',
    tone: 'sun',
    items: [
      { Icon: KeyRound, title: 'PIN itu rahasia', text: 'Jangan kasih tahu siapa pun, termasuk teman dekat.' },
      { Icon: MessageCircleHeart, title: 'Ada yang minta PIN?', text: 'Jangan berikan. Ceritakan ke orang dewasa yang kamu percaya.' },
      { Icon: UserRoundX, title: 'Lupa PIN?', text: 'Minta orang tua mengambil kode reset dari sekolah.' },
    ],
  },
];

export default async function Profile({ searchParams }: { searchParams: Promise<{ pesan?: string }> }) {
  const { pesan } = await searchParams;
  const client = await authedClient(false);
  const [progress, name, ranked] = await Promise.all([loadProgress(client), call<RankName>(client, 'my_rank_name'), call<{ me: { rank: number } | null; hidden: boolean }>(client, 'learning_rank', { p_scope: 'kota' })]);
  return (
    <>
      <AppHeader title="Profil" />
      <section className={`${styles.hero} ${styles.profileHero}`} aria-labelledby="nama">
        <span className={styles.avatar}><HeroKidFace level="sd" who="putri" /></span>
        <div>
          <h2 id="nama">{name.ok ? name.data.pseudonym : 'Sahabat Savora'}</h2>
          <p>SD · {progress ? `Level ${progress.level} · ${levelTitle(progress.level)}` : 'Level belum dimuat'}</p>
        </div>
      </section>
      <Flash code={pesan} />
      <XpCard progress={progress} />
      <RankNameForm name={name.ok ? name.data : null} rank={ranked.ok && !ranked.data.hidden ? ranked.data.me?.rank ?? null : null} back="/sd/app/profil" />

      <SchoolLinkCard client={client} level="sd" kid />
      <PushToggle kid serverOn={Boolean((await cookies()).get(pushCookie)?.value)}
        text="Beri tahu aku di HP ini kalau ada kabar tentang laporanku. Isinya tidak ditampilkan. Tanya orang tuamu dulu sebelum menyalakan, ya." />

      <div className={styles.infoGroups}>
        {groups.map((group) => (
          <section key={group.id} className={styles.infoGroup} aria-labelledby={group.id}>
            <h2 id={group.id}>{group.title}</h2>
            <ul>
              {group.items.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className={`${styles.infoIcon} ${styles[group.tone]}`} aria-hidden="true"><Icon size={22} /></span>
                  <span><strong>{title}</strong>{text}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <form action={logout} className={styles.logout}>
        <button type="submit" className={`${styles.btnGhost} ${styles.btnBlock} ${styles.btnDanger}`}><LogOut size={20} aria-hidden="true" /> Keluar</button>
      </form>
    </>
  );
}
