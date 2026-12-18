import { expect, test } from '@playwright/test';
import { signIn } from './helpers/sign-in';

for (const width of [360, 768, 1440]) {
  test(`SAVORA App /app: sambutan hangat, masuk atau bikin akun, tanpa menu institusi, rapi pada ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/app');
    await expect(page.getByRole('heading', { level: 1, name: 'Selamat datang di SAVORA' })).toBeVisible();
    await expect(page.getByText('Teman belajar yang seru, ruang tumbuh yang aman.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Masuk sekarang' })).toHaveAttribute('href', '/masuk');
    await expect(page.getByRole('link', { name: 'Bikin akun baru' })).toHaveAttribute('href', '/daftar');
    await expect(page.getByRole('link', { name: 'Ada yang bingung? Tanya di sini' })).toHaveAttribute('href', '/bantuan?dari=app');
    // No form and no level choice on the welcome screen.
    await expect(page.getByLabel('Nama pengguna')).toHaveCount(0);
    await expect(page.getByRole('radio')).toHaveCount(0);
    // Students never see the institution door.
    await expect(page.getByRole('link', { name: /Portal|Guru|staf|pemerintah/i })).toHaveCount(0);
    await expect(page.locator('a[href^="/portal"], a[href*="untuk=staf"], a[href^="/sekolah"], a[href^="/pemerintah"]')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('masuk: satu layar untuk semua jenjang; salah sandi tetap di sana dengan pesan lembut', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('link', { name: 'Masuk sekarang' }).click();
  await expect(page).toHaveURL('/masuk');
  await expect(page.getByRole('heading', { level: 1, name: 'Senang ketemu lagi!' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/app');
  await expect(page.getByRole('button', { name: 'Lanjut pakai Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Lupa sandi?' })).toHaveAttribute('href', '/pulihkan');
  await expect(page.getByRole('link', { name: 'Daftar yuk' })).toHaveAttribute('href', '/daftar');
  const other = page.getByRole('navigation', { name: 'Cara masuk lain' });
  await expect(other.getByRole('link', { name: 'Pakai kartu siswa' })).toHaveAttribute('href', '/masuk/kartu');
  await expect(other.getByRole('link', { name: 'Punya kode dari sekolah?' })).toHaveAttribute('href', '/aktivasi');
  await expect(other.getByRole('link', { name: 'Untuk orang tua' })).toHaveAttribute('href', '/wali');
  await expect(other.getByRole('link', { name: 'Merasa tidak aman?' })).toHaveAttribute('href', '/bantuan?dari=app');
  // Older per-level links open the same screen.
  for (const level of ['sd', 'smp', 'sma']) {
    await page.goto(`/masuk?jenjang=${level}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Senang ketemu lagi!' })).toBeVisible();
  }
  await page.getByLabel('Nama pengguna').fill('awan274');
  await page.getByLabel('PIN atau kata sandi', { exact: true }).fill('salah-sekali-123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL('/masuk?galat=masuk');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('belum cocok');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('bikin akun: Google dulu, lalu jenjang; ganti jenjang perlu masuk', async ({ page }) => {
  await page.goto('/app');
  await page.getByRole('link', { name: 'Bikin akun baru' }).click();
  await expect(page).toHaveURL('/daftar');
  await expect(page.getByRole('heading', { level: 1, name: 'Yuk, bikin akunmu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lanjut pakai Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Belum punya akun Google/ })).toHaveAttribute('href', '/daftar/sd');
  await expect(page.getByRole('link', { name: 'Masuk', exact: true })).toHaveAttribute('href', '/masuk');
  // Older per-level sign-up links land on the same screen.
  await page.goto('/daftar/smp');
  await expect(page).toHaveURL('/daftar?jenjang=smp');
  // Changing level needs a session.
  await page.goto('/jenjang');
  await expect(page).toHaveURL('/app');
});

test('kata sandi bisa ditampilkan dan disembunyikan', async ({ page }) => {
  await page.goto('/masuk');
  const secret = page.getByLabel('PIN atau kata sandi', { exact: true });
  await expect(secret).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Tampilkan' }).click();
  await expect(secret).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sembunyikan' }).click();
  await expect(secret).toHaveAttribute('type', 'password');
});

test('login gagal memberi pesan umum tanpa membocorkan akun', async ({ page }) => {
  await signIn(page, 'sd', 'awan274', '000000');
  await expect(page).toHaveURL(/\/masuk\?galat=masuk$/);
  await expect(page.getByRole('main').getByRole('alert')).toContainText('belum cocok');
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

test('bantuan masuk menuju aktivasi dan pemulihan; aktivasi per jenjang tetap tersedia', async ({ page }) => {
  await page.goto('/masuk');
  await page.getByRole('link', { name: 'Punya kode dari sekolah?' }).click();
  await expect(page).toHaveURL('/aktivasi');
  await page.goto('/aktivasi?jenjang=sma');
  await expect(page.getByRole('button', { name: 'Aktifkan dengan Google' })).toBeVisible();
  await expect(page.getByRole('link', { name: /^Buat PIN/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Kembali' })).toHaveAttribute('href', '/masuk?jenjang=sma');
  await page.goto('/masuk');
  await page.getByRole('link', { name: 'Lupa sandi?' }).click();
  await expect(page).toHaveURL('/pulihkan');
  await page.goto('/pulihkan?jenjang=sd');
  await expect(page.getByText('Lupa PIN')).toBeVisible();
  await expect(page.getByText('Lupa kata sandi')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Saya punya kode reset/ })).toHaveAttribute('href', '/pulihkan/kode?jenis=pin');
});

test('Google yang gagal atau belum dikonfigurasi memberi jalan kembali', async ({ page }) => {
  await page.goto('/masuk?galat=google-belum-aktif');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Pakai nama pengguna dan sandi dulu');
  await expect(page.getByLabel('Nama pengguna')).toBeVisible();
});

test('beranda jenjang tanpa sesi tidak membuka data dan kembali ke masuk', async ({ page }) => {
  for (const path of ['/play', '/connect', '/rise', '/status']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/(masuk|app)$/);
  }
});

test('halaman pendukung masuk tersedia', async ({ page }) => {
  for (const [path, heading] of [['/aktivasi', 'Aktifkan akunmu'], ['/pulihkan', 'Lupa akses?'], ['/masuk/kartu', 'Pindai kartu siswa'], ['/pasang', 'Pasang SAVORA'], ['/beranda', 'Aman untuk belajar.'], ['/tentang', 'Aman untuk belajar.'], ['/aktivasi/nama-pengguna', 'Aktifkan dengan nama pengguna'], ['/aktivasi/sd', 'Aktifkan akun SD'], ['/aktivasi/perangkat', 'Daftarkan HP baru'], ['/pulihkan/kode', 'Pakai kode reset']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
  }
  const manifest = await page.request.get('/manifest/savora');
  expect((await manifest.json()).start_url).toBe('/app');
  await page.goto('/privasi');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Datamu');
  await page.goto('/login?galat=masuk');
  await expect(page).toHaveURL(/\/masuk\?galat=masuk$/);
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
  // Without a session both links explain what to do and continue there after signing in.
  await page.getByRole('link', { name: /Punya kode staf/ }).click();
  await expect(page).toHaveURL('/portal?lanjut=gabung-staf');
  await expect(page.getByText(/masukkan kode staf/)).toBeVisible();
  await expect(page.locator('input[name="lanjut"]')).toHaveValue('gabung-staf');
  await page.goto('/portal');
  await page.getByRole('link', { name: /Daftarkan sekolah/ }).click();
  await expect(page).toHaveURL('/portal?lanjut=daftar-sekolah');
  await expect(page.getByText(/isi pendaftaran sekolah/)).toBeVisible();
  await page.goto('/portal');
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

test('Portal: gagal masuk dari "Punya kode staf?" tetap mengingat tujuan', async ({ page }) => {
  await page.goto('/portal?lanjut=gabung-staf');
  await page.getByLabel('Email').fill('bukan-akun@sekolah.example');
  await page.getByLabel('Kata sandi').fill('salah-sekali-123');
  await page.getByRole('button', { name: 'Masuk', exact: true }).click();
  await expect(page).toHaveURL('/portal?galat=masuk&lanjut=gabung-staf');
  await expect(page.locator('input[name="lanjut"]')).toHaveValue('gabung-staf');
});

test('Portal dari situs saat masih masuk sebagai pelajar: tetap di Portal dan bisa keluar dulu', async ({ page }) => {
  const email = process.env.DEMO_SISWA_SMA_EMAIL;
  test.skip(!email, 'Akun demo belum disiapkan (.env.demo.local).');
  await signIn(page, 'sd', email ?? '', process.env.DEMO_SISWA_SMA_PASSWORD ?? '');
  await page.waitForURL(/\/sma\/app/, { timeout: 30_000 });
  await page.goto('/beranda');
  await page.getByRole('navigation', { name: 'Navigasi utama' }).locator('..').getByRole('link', { name: 'Portal institusi' }).click();
  await expect(page).toHaveURL('/portal');
  await expect(page.getByText(/sedang masuk dengan akun pelajar/)).toBeVisible();
  await page.getByRole('button', { name: 'Keluar dari akun pelajar' }).click();
  await expect(page).toHaveURL('/portal?keluar=1', { timeout: 30_000 });
  await expect(page.getByLabel('Email')).toBeVisible();
});

test('alamat utama langsung membuka Aplikasi; situs ada di /beranda', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL('/app');
  await page.goto('/beranda');
  await expect(page.getByRole('heading', { level: 1, name: /Aman untuk belajar/ })).toBeVisible();
  await page.getByRole('link', { name: 'SAVORA, beranda' }).first().click();
  await expect(page).toHaveURL('/beranda');
});

test('bantuan masuk selalu terlihat dan rapi di HP', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/masuk');
  const other = page.getByRole('navigation', { name: 'Cara masuk lain' });
  for (const name of ['Pakai kartu siswa', 'Punya kode dari sekolah?', 'Untuk orang tua', 'Merasa tidak aman?']) await expect(other.getByRole('link', { name })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
