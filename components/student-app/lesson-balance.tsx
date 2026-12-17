'use client';

import { useState } from 'react';
import styles from './teen.module.css';

// A balance scale for 2x + 3 = 11: shows why both sides need the same operation.
const states = [
  { button: 'Awal: 2x + 3 = 11', left: '2x + 3', right: '11', tilt: 0, caption: 'Kedua ruas sama berat, jadi timbangan seimbang.' },
  { button: 'Kiri saja −3', left: '2x', right: '11', tilt: 9, caption: 'Kalau hanya ruas kiri dikurangi 3, timbangan jadi miring. Persamaannya tidak benar lagi.' },
  { button: 'Kedua ruas −3', left: '2x', right: '8', tilt: 0, caption: 'Kedua ruas dikurangi 3, timbangan seimbang lagi: 2x = 8.' },
] as const;

const half = 96; // half the beam length
const pivot = { x: 160, y: 44 };

export function LessonBalance() {
  const [at, setAt] = useState(0);
  const s = states[at];
  const drop = Math.sin((s.tilt * Math.PI) / 180) * half; // right end goes down, left end up
  return (
    <div className={styles.balance}>
      <svg viewBox="0 0 320 150" className={styles.balanceArt} role="img" aria-label={`Timbangan: kiri ${s.left}, kanan ${s.right}. ${s.tilt ? 'Miring.' : 'Seimbang.'}`}>
        <rect x="150" y="50" width="20" height="74" rx="4" fill="#c8d3e3" />
        <rect x="118" y="122" width="84" height="8" rx="4" fill="#9fb0c6" />
        <g className={styles.balanceBeam} style={{ transform: `rotate(${s.tilt}deg)`, transformOrigin: `${pivot.x}px ${pivot.y}px` }}>
          <rect x={pivot.x - half} y={pivot.y - 4} width={half * 2} height="8" rx="4" fill="var(--accent)" />
        </g>
        <g className={styles.balancePan} style={{ transform: `translateY(${-drop}px)` }}>
          <line x1={pivot.x - half + 6} y1={pivot.y} x2={pivot.x - half + 6} y2={pivot.y + 26} stroke="#9fb0c6" strokeDasharray="3 3" />
          <rect x={pivot.x - half - 30} y={pivot.y + 26} width="72" height="26" rx="10" fill="#fff" stroke="var(--accent)" strokeWidth="2" />
          <text x={pivot.x - half + 6} y={pivot.y + 43} textAnchor="middle" className={styles.balanceText}>{s.left}</text>
        </g>
        <g className={styles.balancePan} style={{ transform: `translateY(${drop}px)` }}>
          <line x1={pivot.x + half - 6} y1={pivot.y} x2={pivot.x + half - 6} y2={pivot.y + 26} stroke="#9fb0c6" strokeDasharray="3 3" />
          <rect x={pivot.x + half - 42} y={pivot.y + 26} width="72" height="26" rx="10" fill="#fff7e0" stroke="#f0a400" strokeWidth="2" />
          <text x={pivot.x + half - 6} y={pivot.y + 43} textAnchor="middle" className={styles.balanceText}>{s.right}</text>
        </g>
        <circle cx={pivot.x} cy={pivot.y} r="8" fill="#ffc93c" stroke="#fff" strokeWidth="3" />
      </svg>
      <div className={styles.balanceButtons} role="group" aria-label="Coba langkahnya">
        {states.map((item, i) => (
          <button key={item.button} type="button" aria-pressed={at === i} onClick={() => setAt(i)}>{item.button}</button>
        ))}
      </div>
      <p className={styles.balanceCaption} aria-live="polite">{s.caption}</p>
    </div>
  );
}
