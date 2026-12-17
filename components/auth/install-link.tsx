'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { Download } from 'lucide-react';

const query = '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)';

function subscribe(change: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

// True when SAVORA is already open as an installed app (PWA, iOS home screen, or Android app shell).
function insideApp() {
  return window.matchMedia(query).matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
    || document.referrer.startsWith('android-app://');
}

// "Pasang aplikasi" makes no sense inside the app itself, so it is hidden there.
export function InstallLink({ className }: { className: string }) {
  const hidden = useSyncExternalStore(subscribe, insideApp, () => false);
  if (hidden) return null;
  return <Link href="/pasang" className={className}><Download size={16} aria-hidden="true" /> <span>Pasang aplikasi</span></Link>;
}
