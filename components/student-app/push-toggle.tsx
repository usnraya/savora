'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { removePush, savePush } from '@/app/push-actions';
import styles from './app.module.css';

type State = 'checking' | 'unsupported' | 'ios-install' | 'no-key' | 'denied' | 'off' | 'on' | 'busy' | 'stopping' | 'error';

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

function keyBytes(base64url: string) {
  const padded = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

// Waits for an active service worker (registering it if the app has not yet), so subscribing never
// runs against a worker that is still installing.
async function activeRegistration() {
  if (!(await navigator.serviceWorker.getRegistration('/'))) await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  return navigator.serviceWorker.ready;
}

// A browser step that never answers must not leave the switch stuck. The first subscription on a
// device registers with the push service and can take up to about half a minute.
function within<T>(promise: Promise<T>, ms = 20_000): Promise<T> {
  return Promise.race([promise, new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);
}

const notes: Partial<Record<State, string>> = {
  unsupported: 'Browser ini belum mendukung notifikasi. Coba Chrome di Android atau pasang SAVORA sebagai app.',
  'ios-install': 'Di iPhone, pasang SAVORA dulu: ketuk Bagikan lalu "Tambah ke Layar Utama", buka dari ikonnya, lalu nyalakan di sini.',
  'no-key': 'Notifikasi belum disiapkan di server demo ini.',
  denied: 'Notifikasi diblokir. Izinkan lewat pengaturan situs di browser atau HP, lalu coba lagi.',
  error: 'Notifikasi belum berhasil diubah. Coba lagi sebentar lagi.',
};

// Profil switch: turns Kabar notifications on or off for this device only.
// `serverOn`: the server has this device's subscription for the signed-in account (httpOnly cookie).
const defaultText = 'Beri tahu aku saat ceritaku dibaca moderator, ada jawaban, atau laporanku diperbarui. Isinya tidak pernah ditampilkan di notifikasi.';

// `text`: what the switch is for, in words that fit the level (SD gets simpler words).
export function PushToggle({ serverOn, text = defaultText, kid = false }: { serverOn: boolean; text?: string; kid?: boolean }) {
  const [state, setState] = useState<State>('checking');

  useEffect(() => {
    let cancelled = false;
    const set = (s: State) => { if (!cancelled) setState(s); };
    (async () => {
      if (!publicKey) return set('no-key');
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      if (!supported) {
        const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
        return set(ios ? 'ios-install' : 'unsupported');
      }
      if (Notification.permission === 'denied') return set('denied');
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      set(serverOn && sub && Notification.permission === 'granted' ? 'on' : 'off');
    })().catch(() => set('unsupported'));
    return () => { cancelled = true; };
  }, [serverOn]);

  async function turnOn() {
    setState('busy');
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') return setState(permission === 'denied' ? 'denied' : 'off');
      const reg = await within(activeRegistration());
      const sub = (await reg.pushManager.getSubscription())
        ?? await within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }), 90_000);
      const result = await within(savePush(sub.toJSON()));
      setState(result.ok ? 'on' : 'error');
    } catch {
      setState('error');
    }
  }

  async function turnOff() {
    setState('stopping');
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await within(removePush(sub.endpoint));
        await within(sub.unsubscribe());
      }
      setState('off');
    } catch {
      setState('error');
    }
  }

  const on = state === 'on';
  const usable = state === 'on' || state === 'off' || state === 'error';
  const Icon = on ? Bell : BellOff;
  return (
    <section className={kid ? `${styles.pushCard} ${styles.pushKid}` : styles.pushCard} aria-labelledby="notif-title">
      <div className={styles.pushHead}>
        <span className={styles.studentRowIcon}><Icon size={22} aria-hidden="true" /></span>
        <span className={styles.studentRowBody}>
          <strong id="notif-title">Notifikasi kabar</strong>
          <small id="notif-desc">{text}</small>
        </span>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="notif-title" aria-describedby="notif-desc"
          className={styles.pushSwitch} disabled={!usable}
          onClick={() => (on ? turnOff() : turnOn())}>
          <span aria-hidden="true" />
        </button>
      </div>
      <p className={styles.pushStatus} role="status">
        {state === 'checking' ? 'Memeriksa…' : state === 'busy' ? 'Menyiapkan notifikasi… pertama kali bisa sampai setengah menit.' : state === 'stopping' ? 'Mematikan…' : on ? 'Aktif di perangkat ini.' : notes[state] ?? 'Mati di perangkat ini.'}
      </p>
    </section>
  );
}
