'use client';

import { useEffect } from 'react';

// Registers /sw.js, which only shows an offline page when there is no connection.
// It never stores signed-in pages or personal data. Skipped in development so it cannot hide code changes.
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => undefined);
  }, []);
  return null;
}
