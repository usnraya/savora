import { appIds, buildManifest, getApp } from '@/lib/landing/apps';

export const dynamic = 'force-static';

export function generateStaticParams() {
  return appIds.map((jenjang) => ({ jenjang }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ jenjang: string }> }) {
  const app = getApp((await params).jenjang);
  if (!app) return new Response('Not found', { status: 404 });
  return new Response(JSON.stringify(buildManifest(app)), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
