import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CheckCircle2, School } from 'lucide-react';
import { call } from '@/lib/protection/rpc';
import styles from './app.module.css';

type SchoolLink = { linked?: boolean; school?: string | null; legacy?: boolean };

// Profil: is a school linked? Linking is optional and verified with the student's own code or QR.
export async function SchoolLinkCard({ client, level, kid = false }: { client: SupabaseClient; level: 'sd' | 'smp' | 'sma'; kid?: boolean }) {
  const result = await call<SchoolLink>(client, 'my_school_link');
  if (!result.ok) return null;
  const { linked, school, legacy } = result.data ?? {};
  if (linked && legacy) return null;
  return (
    <section className={`${styles.schoolCard} ${kid ? styles.schoolKid : ''}`} aria-labelledby="sekolah-judul">
      <span className={styles.schoolIcon} aria-hidden="true">{linked ? <CheckCircle2 size={22} /> : <School size={22} />}</span>
      <div>
        <h2 id="sekolah-judul">Sekolah</h2>
        {linked ? (
          <p>Terhubung ke <strong>{school}</strong>. Peringkat sekolah, program, tugas guru, dan layanan BK terbuka.</p>
        ) : (
          <p>{kid ? 'Belum terhubung. Minta kode atau QR ke gurumu, lalu hubungkan bersama orang tua.' : 'Belum terhubung. Hubungkan dengan kode atau QR dari sekolah untuk membuka peringkat sekolah, program, tugas guru, dan layanan BK.'}</p>
        )}
      </div>
      {linked ? <Link href={`/${level}/app/sekolah`} className={styles.schoolBtn}>Sekolahku</Link>
        : <Link href="/hubungkan-sekolah?dari=profil" className={styles.schoolBtn}>Hubungkan</Link>}
    </section>
  );
}
