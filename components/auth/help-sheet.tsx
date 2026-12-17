'use client';

import { useRef } from 'react';
import { CircleHelp, ChevronRight, X } from 'lucide-react';
import styles from './app-entry.module.css';

// Sign-in help. Desktop: a panel beside the form. Phone or app: one button that opens a bottom sheet
// with the same choices, so the form stays short. Uses <dialog> for focus trapping and Escape.
export function HelpSheet({ title, children }: { title: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <div className={`${styles.side} ${styles.helpSide}`}>
        <h2 className={styles.sideTitle}>{title}</h2>
        {children}
      </div>
      <button type="button" className={styles.helpButton} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <span className={styles.helpIcon} aria-hidden="true"><CircleHelp size={20} /></span>
        <span>Butuh bantuan masuk?</span>
        <ChevronRight size={18} aria-hidden="true" className={styles.rowGo} />
      </button>
      <dialog ref={dialog} className={styles.bottomSheet} aria-labelledby="judul-bantuan-masuk"
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
        <div className={styles.sheetBody}>
          <span className={styles.grabber} aria-hidden="true" />
          <div className={styles.sheetHead}>
            <h2 id="judul-bantuan-masuk">{title}</h2>
            <button type="button" className={styles.sheetClose} onClick={close} aria-label="Tutup"><X size={20} aria-hidden="true" /></button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
