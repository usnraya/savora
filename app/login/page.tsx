import { redirect } from 'next/navigation';

// Old address: keep existing links and installed shortcuts working, but serve one sign-in page (/masuk).
export default async function LoginRedirect({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item);
  }
  const rest = query.toString();
  redirect(rest ? `/masuk?${rest}` : '/masuk');
}
