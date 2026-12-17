'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, ExternalLink, Share, SquarePlus } from 'lucide-react';
import styles from './landing.module.css';

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
type Mode = 'checking' | 'installed' | 'prompt' | 'ios' | 'manual';

// Platform is read on the client only (the server renders 'checking'), without setting state in an effect.
const noSubscribe = () => () => {};
function readPlatform(): Mode {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return standalone ? 'installed' : ios ? 'ios' : 'manual';
}

// Real PWA install: uses the browser's own prompt when it offers one, otherwise shows the right manual steps.
export function InstallButton({ appName, openHref }: { appName: string; openHref: string }) {
  const platform = useSyncExternalStore(noSubscribe, readPlatform, (): Mode => 'checking');
  const [override, setMode] = useState<Mode | null>(null);
  const mode = override ?? platform;
  const [event, setEvent] = useState<PromptEvent | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setEvent(e as PromptEvent); setMode('prompt'); };
    const onInstalled = () => { setMode('installed'); setNote(`${appName} sudah terpasang.`); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, [appName]);

  async function install() {
    if (!event) return;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      setNote(choice.outcome === 'accepted' ? 'Pemasangan dimulai. Cari ikonnya di layar utama.' : 'Pemasangan dibatalkan. Kamu bisa mencoba lagi kapan saja.');
    } catch {
      setNote('Pemasangan tidak dapat dimulai. Ikuti langkah manual di bawah.');
      setMode('manual');
    }
    setEvent(null);
  }

  return (
    <div className={styles.installBox}>
      {mode === 'prompt' && (
        <button type="button" className={styles.btnPrimaryLg} onClick={install}><Download size={18} aria-hidden="true" /> Pasang {appName}</button>
      )}
      {mode === 'installed' && <Link href={openHref} className={styles.btnPrimaryLg}><ExternalLink size={18} aria-hidden="true" /> Buka {appName}</Link>}
      {mode !== 'installed' && mode !== 'prompt' && (
        <Link href={openHref} className={styles.btnGhostLg}><ExternalLink size={18} aria-hidden="true" /> Buka di browser</Link>
      )}
      <p className={styles.installNote} role="status" aria-live="polite">{note}</p>

      {mode === 'ios' && (
        <ol className={styles.steps2} aria-label="Langkah memasang di iPhone atau iPad">
          <li>Buka halaman ini di <strong>Safari</strong>.</li>
          <li>Ketuk tombol <strong>Bagikan</strong> <Share size={16} aria-hidden="true" />.</li>
          <li>Pilih <strong>Tambah ke Layar Utama</strong> <SquarePlus size={16} aria-hidden="true" />, lalu ketuk <strong>Tambah</strong>.</li>
        </ol>
      )}
      {mode === 'manual' && (
        <ol className={styles.steps2} aria-label="Langkah memasang secara manual">
          <li><strong>Android (Chrome):</strong> ketuk menu titik tiga, lalu <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
          <li><strong>Komputer (Chrome atau Edge):</strong> klik ikon pasang di kanan kolom alamat, atau menu, lalu <strong>Instal</strong>.</li>
          <li>Kalau pilihan itu tidak muncul, browser-mu belum mendukungnya. Kamu tetap bisa pakai <strong>Buka di browser</strong>.</li>
        </ol>
      )}
    </div>
  );
}
