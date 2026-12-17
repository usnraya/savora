'use client';

import { useEffect, useState } from 'react';

// "Progres baca": how far the student has scrolled through the material. Only goes up, never down.
export function ReadProgress({ target, className }: { target: string; className: string }) {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const read = (window.innerHeight * 0.75 - box.top) / Math.max(box.height, 1);
      const next = Math.round(Math.max(0, Math.min(1, read)) * 100);
      setPct((prev) => Math.max(prev, next));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    frame = requestAnimationFrame(measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [target]);
  return <span className={className}><span aria-hidden="true" /> Progres baca {pct}%</span>;
}
