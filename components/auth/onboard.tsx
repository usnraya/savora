import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Mark } from '@/components/landing/brand';
import o from './onboard.module.css';

export { o as onboardStyles };

const stepNames = ['Jenjang', 'Profil', 'Siap!'] as const;

// The calm white frame of the first screens: welcome, sign-in, level and grade.
export function Onboard({ back, backLabel = 'Kembali', step, children, center = false }: {
  back?: string; backLabel?: string; step?: 1 | 2 | 3; center?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={o.page}>
      <main id="konten" className={o.card}>
        <div className={o.top}>
          {back && <Link href={back} className={o.back} aria-label={backLabel}><ArrowLeft size={22} aria-hidden="true" /></Link>}
          {step ? (
            <ol className={o.steps} aria-label="Langkah daftar">
              {stepNames.map((name, i) => {
                const n = i + 1;
                const cls = n === step ? o.stepOn : n < step ? o.stepDone : '';
                return (
                  <li key={name} className={`${o.step} ${cls}`} aria-current={n === step ? 'step' : undefined}>
                    <span className={o.dot} aria-hidden="true">{n}</span>{name}
                  </li>
                );
              })}
            </ol>
          ) : (
            <span className={o.brand}><Mark size={30} /> savora</span>
          )}
        </div>
        <div className={`${o.body} ${center ? o.center : ''}`}>{children}</div>
      </main>
    </div>
  );
}
