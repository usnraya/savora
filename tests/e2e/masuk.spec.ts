import { expect, test } from '@playwright/test';
import { signIn } from './helpers/sign-in';

for (const width of [360, 768, 1440]) {
  test(`SAVORA App /app meminta memilih jenjang, tanpa menu institusi, rapi pada ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/app');
    await expect(page.getByRole('heading', { level: 1, name: 'Selamat datang di SAVORA' })).toBeVisible();
    await expect(page.getByText('Kamu siswa jenjang apa?')).toBeVisible();
    const levels = page.getByRole('list', { name: 'Pilih jenjang' }).getByRole('link');
    await expect(levels).toHaveCount(3);
    for (const [level, href] of [['SD', '/masuk?jenjang=sd'], ['SMP', '/masuk?jenjang=smp'], ['SMA', '/masuk?jenjang=sma']]) {
      await expect(levels.filter({ hasText: new RegExp(`^${level}`) })).toHaveAttribute('href', href);
    }
    // Only the level name and app name, no grade range next to it.
    await expect(page.getByRole('list', { name: 'Pilih jenjang' })).not.toContainText('Kelas');
    // Short start screen: purpose of each level, one help link, the demo reminder. No website links.
    await expect(page.getByRole('list', { name: 'Pilih jenjang' })).toContainText('Belajar dan bermain');
    await expect(page.getByRole('link', { name: 'Butuh bantuan?' })).toHaveAttribute('href', '/bantuan?dari=app');
    await expect(page.getByText('Data contoh, bukan data nyata.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pasang aplikasi' })).toBeVisible();
    for (const name of [/Kenali SAVORA/, /Akun baru dari sekolah/, /^Orang tua$/, /^Ketentuan$/, /^Tentang SAVORA$/]) {
      await expect(page.getByRole('link', { name })).toHaveCount(0);
    }
    await expect(page.getByText('Halo, sahabat SAVORA!', { exact: false })).toHaveCount(0);
    // Students never see the institution door.
    await expect(page.getByRole('link', { name: /Portal|Guru|staf|pemerintah/i })).toHaveCount(0);
    await expect(page.locator('a[href^="/portal"], a[href*="untuk=staf"], a[href^="/sekolah"], a[href^="/pemerintah"]')).toHaveCount(0);
    // No sign-in form before a level is chosen.
    await expect(page.getByLabel('Nama pengguna')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('tiap jenjang hanya menampilkan cara masuk yang sesuai, dan bisa ganti jenjang', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('link', { name: /^SD/ }).click();
  await expect(page).toHaveURL('/masuk?jenjang=sd');
  await expect(page.getByRole('heading', { level: 1, name: 'Masuk SAVORA Play' })).toBeVisible();
  await expect(page.getByLabel('PIN', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Pindai kartu siswa' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Google/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /^Punya kode dari guru\? Aktifkan akun yang dibuat sekolah/ })).toHaveAttribute('href', '/aktivasi/sd');
  // Hybrid sign-up: no school code needed; a parent helps.
  await expect(page.getByRole('link', { name: 'Daftar bersama orang tua' })).toHaveAttribute('href', '/daftar/sd');
  await expect(page.getByRole('link', { name: /^Untuk orang tua/ })).toHaveAttribute('href', '/wali');

  await page.getByRole('link', { name: 'Ganti jenjang' }).click();
  await expect(page).toHaveURL('/app');
  await page.getByRole('link', { name: /^SMP/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Masuk SAVORA Connect' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Masuk atau daftar dengan Google' })).toBeVisible();
  await expect(page.getByText('Belum punya akun? Pakai Google untuk daftar sendiri, tanpa kode sekolah.')).toHaveCount(0);
  await expect(page.getByLabel('Kata sandi', { exact: true })).toBeVisible();

  await page.goto('/masuk?jenjang=sma');
  await expect(page.getByRole('heading', { level: 1, name: 'Masuk SAVORA Rise' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Masuk atau daftar dengan Google' })).toBeVisible();
  // A wrong password stays on the chosen level.
  await page.getByLabel('Nama pengguna').fill('awan274');
  await page.getByLabel('Kata sandi', { exact: true }).fill('salah-sekali-123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL('/masuk?jenjang=sma&galat=masuk');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Belum berhasil masuk.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('kata sandi bisa ditampilkan dan disembunyikan', async ({ page }) => {
  await page.goto('/masuk?jenjang=smp');
  const secret = page.getByLabel('Kata sandi', { exact: true });
  await expect(secret).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Tampilkan' }).click();
  await expect(secret).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sembunyikan' }).click();
  await expect(secret).toHaveAttribute('type', 'password');
});

test('login gagal memberi pesan umum tanpa membocorkan akun', async ({ page }) => {
  await signIn(page, 'sd', 'awan274', '000000');
  await expect(page).toHaveURL(/\/masuk\?jenjang=sd&galat=masuk$/);
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Belum berhasil masuk.');
});

test('Masuk dengan Google menuju Google dengan PKCE, state, nonce, dan pilihan akun', async ({ request }) => {
  const res = await request.post('/auth/google', { maxRedirects: 0 });
  expect(res.status()).toBe(303);
  const location = new URL(res.headers().location ?? 'http://x/');
  if (location.pathname === '/masuk') {
    // Google keys not configured on this machine: must fail closed.
    expect(location.search).toBe('?galat=google-belum-aktif');
    return;
  }
  expect(location.host).toBe('accounts.google.com');
  const q = location.searchParams;
  expect(q.get('code_challenge_method')).toBe('S256');
  expect(q.get('prompt')).toBe('select_account');
  expect(q.get('scope')).toBe('openid email');
  expect(q.get('redirect_uri')).toMatch(/\/auth\/google\/callback$/);
  expect(q.get('state')?.length).toBeGreaterThan(20);
  expect(q.get('nonce')?.length).toBeGreaterThan(20);
  const cookie = res.headersArray().find((h) => h.name.toLowerCase() === 'set-cookie' && h.value.startsWith('savora_oidc='));
  expect(cookie?.value).toMatch(/HttpOnly/i);
});

test('aktivasi menampilkan SD, SMP, dan SMA dengan pilihan yang jelas', async ({ page }) => {
  await page.goto('/aktivasi');
  for (const level of ['SD', 'SMP', 'SMA']) await expect(page.getByRole('heading', { level: 2, name: level, exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Buat PIN/ })).toHaveAttribute('href', '/aktivasi/sd');
  await expect(page.getByRole('button', { name: /Google/ })).toHaveCount(2);
  await expect(page.getByRole('link', { name: /^Pakai nama pengguna/ })).toHaveCount(2);
  // App only: no website or institution links, and no transfer link that needs a session.
  await expect(page.locator('a[href^="/persiapan"], a[href^="/portal"], a[href^="/pindah"]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('aktivasi dari halaman jenjang hanya menampilkan cara jenjang itu', async ({ page }) => {
  await page.goto('/masuk?jenjang=sd');
  await page.getByRole('link', { name: /^Punya kode dari guru/ }).click();
  await expect(page).toHaveURL('/aktivasi/sd');
  await page.goto('/aktivasi?jenjang=sma');
  await expect(page.getByRole('button', { name: 'Aktifkan dengan Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Buat PIN/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/masuk?jenjang=sma');
  await page.goto('/masuk?jenjang=sd');
  await page.getByRole('link', { name: /^Lupa akses/ }).click();
  await expect(page).toHaveURL('/pulihkan?jenjang=sd');
  await expect(page.getByText('Lupa PIN')).toBeVisible();
  await expect(page.getByText('Lupa kata sandi')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Saya punya kode reset/ })).toHaveAttribute('href', '/pulihkan/kode?jenis=pin');
});

test('Google yang gagal atau belum dikonfigurasi memberi jalan kembali', async ({ page }) => {
  // Without a level the old address now opens the App start screen, keeping the message.
  await page.goto('/masuk?galat=google-belum-aktif');
  await expect(page).toHaveURL('/app?galat=google-belum-aktif');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Gunakan nama pengguna dan kata sandi.');
  await expect(page.getByRole('list', { name: 'Pilih jenjang' })).toBeVisible();
});

test('beranda jenjang tanpa sesi tidak membuka data dan kembali ke masuk', async ({ page }) => {
  for (const path of ['/play', '/connect', '/rise', '/status']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/(masuk|app)$/);
  }
});

test('halaman pendukung masuk tersedia', async ({ page }) => {
  for (const [path, heading] of [['/aktivasi', 'Aktifkan akunmu'], ['/pulihkan', 'Lupa akses?'], ['/masuk/kartu', 'Pindai kartu siswa'], ['/pasang', 'Pasang SAVORA'], ['/beranda', 'Kamu boleh belajar.'], ['/tentang', 'Kamu boleh belajar.'], ['/aktivasi/nama-pengguna', 'Aktifkan dengan nama pengguna'], ['/aktivasi/sd', 'Aktifkan akun SD'], ['/aktivasi/perangkat', 'Daftarkan HP baru'], ['/pulihkan/kode', 'Pakai kode reset']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
  }
  const manifest = await page.request.get('/manifest/savora');
  expect((await manifest.json()).start_url).toBe('/app');
  await page.goto('/privasi');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Datamu');
  await page.goto('/login?galat=masuk');
  await expect(page).toHaveURL(/\/app\?galat=masuk$/);
});

test('aktivasi Google tanpa sesi aktivasi meminta mulai ulang, tidak meminta kode', async ({ page }) => {
  await page.goto('/aktivasi/google');
  await expect(page.getByRole('heading', { level: 1, name: 'Sesi aktivasi sudah berakhir' })).toBeVisible();
  await expect(page.getByLabel('Kode aktivasi dari sekolah')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mulai ulang dengan Google' })).toBeVisible();
});

test('aktivasi SD meminta pendamping dan menolak PIN mudah', async ({ page }) => {
  await page.goto('/aktivasi/sd');
  await page.getByLabel('Nama pengguna', { exact: true }).fill('alya017');
  await page.getByLabel(/Kode aktivasi/).fill('ABCD-EFGH-JKMN');
  await page.getByLabel(/Saya orang tua/).check();
  await page.getByLabel('Buat PIN 6 angka').fill('123456');
  await page.getByLabel('Ketik ulang PIN').fill('123456');
  await page.getByRole('button', { name: 'Aktifkan di HP ini' }).click();
  await expect(page).toHaveURL(/galat=pin-lemah/);
  await expect(page.getByRole('alert').filter({ hasText: 'PIN' })).toContainText('6 angka');
});

test('kartu tanpa kamera kembali ke nama pengguna', async ({ page }) => {
  await page.addInitScript(() => { delete (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector; });
  await page.goto('/masuk/kartu');
  await page.getByRole('button', { name: 'Nyalakan kamera' }).click();
  await expect(page.getByText('Ketik nama penggunamu untuk melanjutkan.')).toBeVisible();
  await expect(page.getByLabel('PIN')).toHaveCount(0);
});

test('perangkat dan sesi memerlukan masuk', async ({ page }) => {
  await page.goto('/profil/perangkat');
  await expect(page).toHaveURL(/\/(masuk|app)$/);
});

test('halaman setelah keluar meminta peramban membersihkan cache dan penyimpanan', async ({ request }) => {
  for (const door of ['/app', '/portal']) {
    const response = await request.get(`${door}?keluar=1`);
    expect(response.headers()['clear-site-data']).toBe('"cache", "storage"');
    expect(response.headers()['cache-control']).toContain('no-store');
  }
});

test('keluar lalu tekan kembali tidak menampilkan data siswa sebelumnya', async ({ page }) => {
  const email = process.env.DEMO_SISWA_SMP_EMAIL;
  test.skip(!email, 'Akun demo belum disiapkan (.env.demo.local).');
  await signIn(page, 'sd', email ?? '', process.env.DEMO_SISWA_SMP_PASSWORD ?? '');
  await page.waitForURL(/\/smp\/app/, { timeout: 30_000 });
  await page.goto('/smp/app/profil');
  await page.getByRole('button', { name: /Keluar/ }).click();
  await page.waitForURL(/\/app\?keluar=1$/);
  await page.goBack();
  // The server re-checks the (now missing) session instead of the browser showing a cached page.
  await expect(page).toHaveURL(/\/(app\?keluar=1|masuk|akses-ditolak)/);
  await expect(page.getByRole('button', { name: /Keluar/ })).toHaveCount(0);
});

test('SAVORA Portal: pintu terpisah untuk institusi, tanpa Google atau kartu', async ({ page }) => {
  await page.goto('/beranda');
  await page.getByRole('navigation', { name: 'Navigasi utama' }).locator('..').getByRole('link', { name: 'Portal institusi' }).click();
  await expect(page).toHaveURL('/portal');
  await expect(page.getByRole('heading', { level: 1, name: 'Masuk ke Portal' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Punya kode staf/ })).toHaveAttribute('href', '/gabung-staf');
  await expect(page.getByRole('link', { name: /Daftarkan sekolah/ })).toHaveAttribute('href', '/daftar-sekolah');
  // The old staff address still lands on the Portal.
  await page.goto('/masuk?untuk=staf');
  await expect(page).toHaveURL('/portal');
  await expect(page.getByLabel('Email')).toHaveAttribute('type', 'email');
  await expect(page.getByRole('button', { name: /Google/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Pindai kartu siswa' })).toHaveCount(0);
  await page.getByLabel('Email').fill('bukan-akun@sekolah.example');
  await page.getByLabel('Kata sandi').fill('salah-sekali-123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL('/portal?galat=masuk');
  await expect(page.getByRole('alert').filter({ hasText: 'email' })).toBeVisible();
});

test('alamat utama langsung membuka Aplikasi; situs ada di /beranda', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/app');
  await page.goto('/beranda');
  await expect(page.getByRole('heading', { level: 1, name: /Kamu boleh belajar/ })).toBeVisible();
  await page.getByRole('link', { name: 'SAVORA, beranda' }).first().click();
  await expect(page).toHaveURL('/beranda');
});

test('bantuan masuk: panel di desktop, bottom sheet di HP', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/masuk?jenjang=sd');
  await expect(page.getByRole('navigation', { name: 'Bantuan masuk' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Butuh bantuan masuk?' })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('navigation', { name: 'Bantuan masuk' })).toBeHidden();
  await page.getByRole('button', { name: 'Butuh bantuan masuk?' }).click();
  const sheet = page.getByRole('dialog', { name: 'Butuh bantuan?' });
  await expect(sheet).toBeVisible();
  for (const name of [/^Punya kode dari guru/, /^Pakai HP baru/, /^Untuk orang tua/, /^Lupa akses/, /^Merasa tidak aman/]) await expect(sheet.getByRole('link', { name })).toBeVisible();
  // Help is offered once: no second "Butuh bantuan?" link in the footer.
  await expect(page.getByRole('link', { name: 'Butuh bantuan?', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await page.getByRole('button', { name: 'Butuh bantuan masuk?' }).click();
  await sheet.getByRole('button', { name: 'Tutup' }).click();
  await expect(sheet).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
