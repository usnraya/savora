'use client';

import { useActionState } from 'react';
import { Printer, QrCode } from 'lucide-react';
import { issueCard, revokeCard, type CardState } from '@/app/(workspace)/[role]/akun-siswa/actions';
import styles from './school.module.css';

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Opens a print-only page with the card. The QR is shown once; a new card revokes the old one.
function printCard(card: Extract<CardState, { kind: 'issued' }>) {
  const view = window.open('', '_blank', 'width=480,height=640');
  if (!view) return;
  view.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Kartu masuk SAVORA</title>
<style>
  body{margin:0;font-family:system-ui,sans-serif;color:#0f2342;display:grid;place-items:center;min-height:100vh}
  .card{width:85.6mm;min-height:54mm;box-sizing:border-box;padding:4mm;border:1px solid #cbd5e1;border-radius:4mm;display:grid;grid-template-columns:30mm 1fr;gap:4mm;align-items:center}
  img{width:30mm;height:30mm}
  h1{margin:0 0 1mm;font-size:11pt}
  p{margin:0 0 1.5mm;font-size:8pt;line-height:1.35}
  .u{font-family:ui-monospace,monospace;font-size:10pt;font-weight:700}
  @media print{body{min-height:auto;display:block}.card{margin:10mm}}
</style></head><body><div class="card">
  <img src="${card.qr}" alt="Kode QR kartu masuk">
  <div><h1>Kartu masuk SAVORA</h1>
  <p>${escape(card.school)}</p>
  <p class="u">${escape(card.username)}</p>
  <p>Pindai kartu ini, lalu ketik PIN. Kartu saja tidak bisa membuka akun.</p></div>
</div><script>window.onload=function(){window.print()}</script></body></html>`);
  view.document.close();
}

export function StudentCardForm({ school, account, hasCard }: { school: string; account: string; hasCard: boolean }) {
  const [state, run, pending] = useActionState<CardState, FormData>(issueCard, { kind: 'idle' });
  return (
    <div className={styles.codeCell}>
      <form action={run}>
        <input type="hidden" name="sekolah" value={school} />
        <input type="hidden" name="akun" value={account} />
        <button type="submit" className={styles.miniButton} disabled={pending}>
          <QrCode size={13} aria-hidden="true" /> {hasCard ? 'Kartu baru' : 'Buat kartu QR'}
        </button>
      </form>
      {hasCard && state.kind !== 'issued' && (
        <form action={revokeCard} className={styles.inlineForm}>
          <input type="hidden" name="sekolah" value={school} />
          <input type="hidden" name="akun" value={account} />
          <span>Kartu aktif</span>
          <button type="submit" className={styles.miniQuiet}>Cabut</button>
        </form>
      )}
      {state.kind === 'issued' && (
        <div className={styles.cardShown} role="status">
          {/* eslint-disable-next-line @next/next/no-img-element -- one-time data URL, never cached */}
          <img src={state.qr} alt={`Kode QR kartu masuk untuk ${state.username}`} width={120} height={120} />
          <small>Kartu lama sudah tidak berlaku. QR ini hanya ditampilkan sekali, jadi cetak sekarang.</small>
          <button type="button" className={styles.miniButton} onClick={() => printCard(state)}>
            <Printer size={13} aria-hidden="true" /> Cetak kartu
          </button>
        </div>
      )}
      {state.kind === 'error' && <p className={styles.formError} role="alert">{state.message}</p>}
    </div>
  );
}
