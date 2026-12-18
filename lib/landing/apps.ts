// The three student apps offered on the "download" demo. Installing only saves a shortcut (PWA);
// it grants nothing: /buka/<jenjang> and every page behind it re-check the signed-in role on the server.
export type AppId = 'sd' | 'smp' | 'sma';

export type AppInfo = {
  id: AppId;
  name: string;
  level: string;
  grades: string;
  tagline: string;
  theme: string;
  background: string;
  features: { text: string; available: boolean }[];
};

export const apps: Record<AppId, AppInfo> = {
  sd: {
    id: 'sd', name: 'SAVORA SD', level: 'SD', grades: 'Kelas 1–6',
    tagline: 'Belajar, bermain, dan kumpulkan XP dengan aman.',
    theme: '#2b6cf0', background: '#EAF4FF',
    features: [
      { text: 'Empat latihan, XP, level, dan tantangan', available: true },
      { text: 'Prestasi dan badge pribadi', available: true },
      { text: 'Lapor Bantuan dan panduan bantuan', available: true },
      { text: 'Kuis IPA, IPS, dan PPKn', available: true },
      { text: 'Tanding cerdas cermat dan rank sekolah sampai nasional', available: true },
    ],
  },
  smp: {
    id: 'smp', name: 'SAVORA SMP', level: 'SMP', grades: 'Kelas 7–9',
    tagline: 'Temukan ruangmu: bercerita dengan aman dan cari bantuan.',
    theme: '#1e5be0', background: '#EAF4FF',
    features: [
      { text: 'Safe Space dengan moderasi manusia', available: true },
      { text: 'Pusat Laporan rahasia dan pemantauan status', available: true },
      { text: 'Materi, latihan, dan Study Circle yang dimoderasi', available: true },
    ],
  },
  sma: {
    id: 'sma', name: 'SAVORA SMA', level: 'SMA', grades: 'Kelas 10–12',
    tagline: 'Bangun masa depanmu di ruang yang aman.',
    theme: '#5F4BC4', background: '#F1EDFF',
    features: [
      { text: 'Safe Space dengan moderasi manusia', available: true },
      { text: 'Pusat Laporan rahasia dan pemantauan status', available: true },
      { text: 'Refleksi minat, jelajah jurusan dan karier, rencana masa depan', available: true },
      { text: 'Materi dan latihan khusus SMA', available: false },
    ],
  },
};

export const appIds = Object.keys(apps) as AppId[];

export function getApp(value: string): AppInfo | null {
  return Object.hasOwn(apps, value) ? apps[value as AppId] : null;
}

// Where /buka/<jenjang> sends a signed-in user. The destination re-checks the role itself.
export const appHome: Record<AppId, string> = { sd: '/sd/app', smp: '/smp/app', sma: '/sma/app' };

export function buildManifest(app: AppInfo) {
  return {
    id: `/buka/${app.id}`,
    name: app.name,
    short_name: app.name.replace('SAVORA ', ''),
    description: `${app.name} (${app.level}): ${app.tagline} Prototipe dengan data fiktif.`,
    lang: 'id',
    dir: 'ltr',
    start_url: `/buka/${app.id}`,
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: app.background,
    theme_color: app.theme,
    categories: ['education', 'kids'],
    icons: [
      { src: '/icons/savora-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/savora-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/savora-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
