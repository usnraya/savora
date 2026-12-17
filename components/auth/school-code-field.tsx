'use client';

import { useEffect, useRef, useState } from 'react';
import { QrCode, X } from 'lucide-react';
import styles from './auth.module.css';

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;
type Mode = 'idle' | 'scanning' | 'unsupported' | 'denied';

// A school QR holds a link to /hubungkan-sekolah#kode=XXXX-XXXX-XXXX. The code sits in the fragment,
// so it never reaches server logs. Opening the link with the phone camera fills this field; the
// in-app scanner reads the same QR. The student still confirms before anything changes.
export function codeFrom(raw: string): string | null {
  const text = raw.trim();
  const fromLink = /[#&]kode=([A-Za-z0-9-]{8,24})/.exec(text);
  const value = fromLink ? fromLink[1] : /^[A-Za-z0-9-]{8,24}$/.test(text) ? text : null;
  return value ? value.toUpperCase() : null;
}

export function SchoolCodeField() {
  const input = useRef<HTMLInputElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [mode, setMode] = useState<Mode>('idle');
  const [found, setFound] = useState(false);

  const stop = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  };

  function fill(code: string) {
    if (input.current) input.current.value = code;
    setFound(true);
    input.current?.focus();
  }

  useEffect(() => {
    const code = codeFrom(window.location.hash);
    if (code && input.current) {
      // Opened from a school QR link: fill the field without a re-render.
      input.current.value = code;
      if (hint.current) hint.current.textContent = 'Kode dari QR sudah terisi. Tekan Periksa kode untuk melanjutkan.';
      // Drop the code from the address bar and history.
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    return stop;
  }, []);

  function accept(raw: string) {
    const code = codeFrom(raw);
    if (!code) return false;
    stop();
    setMode('idle');
    fill(code);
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

  return (
    <>
      <div className={styles.field}>
        <label htmlFor="kode">Kode dari sekolah</label>
        <input ref={input} className={`${styles.input} ${styles.codeInput}`} id="kode" name="kode" required autoComplete="off"
          autoCapitalize="characters" spellCheck={false} maxLength={24} placeholder="XXXX-XXXX-XXXX" aria-describedby="kode-hint" />
        <p id="kode-hint" ref={hint} className={styles.hint} role="status">
          {found ? 'Kode terisi. Tekan Periksa kode untuk melanjutkan.' : 'Kode atau QR khusus untukmu, dari wali kelas atau admin sekolah.'}
        </p>
      </div>
      <div className={styles.scanner}>
        <video ref={video} className={styles.video} muted playsInline aria-label="Tampilan kamera untuk memindai QR sekolah" hidden={mode !== 'scanning'} />
        {mode === 'scanning' ? (
          <button type="button" className={`${styles.secondary} ${styles.outlined}`} onClick={() => { stop(); setMode('idle'); }}>
            <X size={18} aria-hidden="true" /> Tutup kamera
          </button>
        ) : (
          <button type="button" className={`${styles.secondary} ${styles.outlined}`} onClick={start}>
            <QrCode size={18} aria-hidden="true" /> Pindai QR dari sekolah
          </button>
        )}
        {mode === 'scanning' && <p className={styles.hint} role="status">Arahkan QR dari sekolah ke kamera.</p>}
        {(mode === 'unsupported' || mode === 'denied') && (
          <p className={styles.note} role="status">{mode === 'denied' ? 'Kamera tidak bisa digunakan.' : 'Browser ini belum bisa memakai kamera.'} Ketik kodenya saja, ya.</p>
        )}
      </div>
    </>
  );
}
