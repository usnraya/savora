import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft, ChevronRight, Info } from 'lucide-react';
import { Asha, type AshaPose } from '@/components/landing/art';

// Shared frame for public information pages (persiapan, privasi, ketentuan, orang tua).
// Same look as /bantuan: back pill, soft header with the mascot, white section cards.

const focus = 'focus-visible:outline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1D57A5]';

export function InfoPage({ eyebrow, title, lede, pose = 'welcome', back = { href: '/beranda', label: 'Kembali ke beranda' }, children }: {
  eyebrow: string; title: string; lede: string; pose?: AshaPose;
  back?: { href: string; label: string }; children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-[#EEF4FA] text-[#0F2342]">
      <main className="mx-auto max-w-3xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8">
        <Link href={back.href} className={`inline-flex min-h-10 items-center gap-2 rounded-full border border-[#DCE5F0] bg-white px-4 text-sm font-semibold text-[#1D57A5] shadow-[0_2px_8px_rgba(15,35,66,0.05)] hover:border-[#B8C7D8] ${focus}`}>
          <ArrowLeft size={16} aria-hidden="true" /> {back.label}
        </Link>

        <header className="mt-5 grid items-center gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#DCEBFF] to-[#F3F8FF] p-6 sm:grid-cols-[1fr_150px] sm:p-8">
          <div>
            <p className="text-sm font-bold text-[#1D57A5]">{eyebrow}</p>
            <h1 className="mt-2 font-[Poppins] text-[28px] font-bold leading-tight sm:text-[32px]">{title}</h1>
            <p className="mt-3 text-[15.5px] leading-7 text-[#3D4F66]">{lede}</p>
          </div>
          <svg viewBox="0 0 200 220" className="mx-auto hidden w-[150px] sm:block" aria-hidden="true"><Asha pose={pose} /></svg>
        </header>

        {children}

        <InfoNote title="Tentang prototipe ini.">
          SAVORA masih prototipe dengan data fiktif dan bukan layanan darurat. Jangan masukkan data pribadi atau cerita kejadian nyata.
        </InfoNote>

        <nav className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-[#1D57A5]" aria-label="Informasi lain">
          <Link className={`underline-offset-4 hover:underline ${focus}`} href="/persiapan">Persiapan</Link>
          <Link className={`underline-offset-4 hover:underline ${focus}`} href="/orang-tua">Untuk orang tua</Link>
          <Link className={`underline-offset-4 hover:underline ${focus}`} href="/privasi">Privasi</Link>
          <Link className={`underline-offset-4 hover:underline ${focus}`} href="/ketentuan">Ketentuan</Link>
          <Link className={`underline-offset-4 hover:underline ${focus}`} href="/bantuan">Bantuan</Link>
        </nav>
      </main>
    </div>
  );
}

export function InfoSection({ id, title, lede, children }: { id: string; title: string; lede?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-6 scroll-mt-6 rounded-[24px] border border-[#E2EBF4] bg-white p-5 shadow-[0_16px_40px_rgba(15,35,66,0.06)] sm:p-7" aria-labelledby={`${id}-judul`}>
      <h2 id={`${id}-judul`} className="font-[Poppins] text-xl font-bold">{title}</h2>
      {lede && <p className="mt-1 text-[14.5px] leading-6 text-[#4B5D73]">{lede}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export type InfoIcon = React.ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
export type InfoItem = { icon: InfoIcon | LucideIcon; tone: string; title: string; text: React.ReactNode };

/** Icon rows, e.g. "what to prepare" or "what we store". */
export function InfoList({ items }: { items: InfoItem[] }) {
  return (
    <ul className="grid gap-3">
      {items.map(({ icon: Icon, tone, title, text }) => (
        <li key={title} className="flex gap-4 rounded-2xl border border-[#EDF2F7] p-4">
          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={22} aria-hidden="true" /></span>
          <div>
            <h3 className="font-bold leading-snug">{title}</h3>
            <div className="mt-1 text-[14.5px] leading-6 text-[#4B5D73]">{text}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Plain bullet list for short rules. */
export function InfoBullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="grid gap-2 text-[15px] leading-7 text-[#33465E]">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3"><span aria-hidden="true" className="mt-[11px] size-1.5 shrink-0 rounded-full bg-[#1D57A5]" /><span>{item}</span></li>
      ))}
    </ul>
  );
}

export function InfoLinks({ links }: { links: { href: string; icon: LucideIcon; title: string; text: string }[] }) {
  return (
    <ul className="mt-4 grid gap-3">
      {links.map(({ href, icon: Icon, title, text }) => (
        <li key={href}>
          <Link href={href} className={`flex h-full items-center gap-3 rounded-2xl border border-[#E2EBF4] bg-white p-4 hover:border-[#B8C7D8] ${focus}`}>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E6F0FD] text-[#1D57A5]"><Icon size={19} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{title}</span>
              <span className="block text-[13.5px] leading-5 text-[#6B7785]">{text}</span>
            </span>
            <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[#94A3B8]" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function InfoNote({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <aside className="mt-6 flex gap-3 rounded-2xl border border-[#CFE1F7] bg-[#EDF5FF] p-4 text-[#24466F]" aria-label={title ?? 'Catatan'}>
      <Info size={19} aria-hidden="true" className="mt-0.5 shrink-0" />
      <p className="text-[14.5px] leading-6">{title && <strong>{title} </strong>}{children}</p>
    </aside>
  );
}
