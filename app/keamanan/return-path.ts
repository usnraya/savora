// Only same-site staff pages are allowed as a return target after MFA.
export function safeReturn(value: string | undefined | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/sekolah/akun-siswa';
  return /^\/(sekolah\/akun-siswa|verifikasi-sekolah)(\/[a-z-]*)?(\?[A-Za-z0-9=&%-]*)?$/.test(value) ? value : '/sekolah/akun-siswa';
}
