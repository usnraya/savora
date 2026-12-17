'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { login } from '@/app/login/actions';
import { SubmitButton } from './submit-button';
import styles from './auth.module.css';

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;
type Mode = 'idle' | 'scanning' | 'found' | 'unsupported' | 'denied';

// The QR holds only a random, revocable identifier ("savora-kartu:<token>"). It replaces typing the
// username; the PIN and a registered device are still required. Nothing is shown about the owner.
export function CardScanner() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<Mode>('idle');
  const [token, setToken] = useState('');

  useEffect(() => () => stream.current?.getTracks().forEach((track) => track.stop()), []);

  function accept(raw: string) {
    const match = /^savora-kartu:([A-Za-z0-9_-]{20,64})$/.exec(raw);
    if (!match) return false;
    setToken(match[1]);
    setMode('found');
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    return true;
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) { setMode('unsupported'); return; }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch {
      setMode('denied');
      return;
    }
    const element = video.current;
    if (!element) return;
    element.srcObject = stream.current;
    await element.play().catch(() => undefined);
    setMode('scanning');

    // Chrome/Android have a built-in detector; elsewhere (e.g. iPhone Safari) decode frames with jsQR.
    const Barcode = (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector;
    const detector = Barcode ? new Barcode({ formats: ['qr_code'] }) : null;
    const decode = detector ? null : (await import('jsqr')).default;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    const tick = async () => {
      if (!stream.current) return;
      try {
        if (detector) {
          const codes = await detector.detect(element);
          if (codes.some((code) => accept(code.rawValue))) return;
        } else if (decode && context && element.videoWidth) {
          canvas.width = element.videoWidth;
          canvas.height = element.videoHeight;
          context.drawImage(element, 0, 0, canvas.width, canvas.height);
          const frame = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = decode(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' });
          if (code && accept(code.data)) return;
        }
      } catch { /* keep scanning */ }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (mode === 'found') {
    return (
      <form action={login} className={styles.form}>
        <p className={styles.success} role="status">Kartu terbaca. Sekarang masukkan PIN-mu.</p>
        <input type="hidden" name="kartu" value={token} />
        <div className={styles.field}>
          <label htmlFor="secret">PIN</label>
          <input id="secret" name="secret" className={`${styles.input} ${styles.pinInput}`} type="password" inputMode="numeric"
            pattern="[0-9]{6}" maxLength={6} required autoComplete="current-password" autoFocus />
        </div>
        <SubmitButton>Masuk</SubmitButton>
      </form>
    );
  }

  return (
    <div className={styles.scanner}>
      <video ref={video} className={styles.video} muted playsInline aria-label="Tampilan kamera untuk memindai kartu" hidden={mode !== 'scanning'} />
      {mode === 'idle' && <button type="button" className={styles.primary} onClick={start}>Nyalakan kamera</button>}
      {mode === 'scanning' && <p className={styles.hint} role="status">Arahkan kode QR di kartumu ke kamera.</p>}
      {(mode === 'unsupported' || mode === 'denied') && (
        <p className={styles.note} role="status">
          {mode === 'denied' ? 'Kamera tidak bisa digunakan.' : 'Browser ini belum bisa memakai kamera.'} Ketik nama penggunamu untuk melanjutkan.
        </p>
      )}
      <Link href="/masuk?jenjang=sd" className={styles.secondary}>Ketik nama pengguna</Link>
    </div>
  );
}
