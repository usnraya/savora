export const dynamic = 'force-static';

// Single SAVORA install. Only public assets; no profile or class data is cached by the app.
export function GET() {
  const manifest = {
    id: '/',
    name: 'SAVORA',
    short_name: 'SAVORA',
    description: 'SAVORA: satu aplikasi belajar dan perlindungan untuk SD, SMP, dan SMA. Prototipe dengan data fiktif.',
    lang: 'id',
    dir: 'ltr',
    start_url: '/app',
    scope: '/',
    display: 'standalone',
    background_color: '#EAF4FF',
    theme_color: '#245EA8',
    categories: ['education', 'kids'],
    icons: [
      { src: '/icons/savora-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/savora-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/savora-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
