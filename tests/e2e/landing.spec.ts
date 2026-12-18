import { expect, test } from '@playwright/test';

for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test(`landing SAVORA terbaca dan tanpa gulir horizontal pada ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/tentang');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Aman untuk belajar.');
    await expect(page.getByText('Prototipe demo · Gunakan data fiktif.')).toBeVisible();
    await expect(page.getByRole('link', { name: /Kenali ruangmu/ }).first()).toBeVisible();
    await expect(page.getByText(/Belum ada penanganan aktif|belum ada penanganan aktif/)).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('navigasi desktop: menu Eksplorasi bisa dibuka, dipakai keyboard, dan ditutup dengan Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tentang');
  const button = page.getByRole('button', { name: 'Eksplorasi' });
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  for (const name of ['SAVORA Play', 'SAVORA Connect', 'SAVORA Rise', 'SAVORA School', 'SAVORA Protect']) {
    await expect(page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(button).toBeFocused();
});

test('navigasi desktop: tautan Ruang Aman dan Cara Kerja menuju bagian yang ada', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tentang');
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Ruang Aman' }).click();
  await expect(page).toHaveURL(/#safe-space$/);
  await expect(page.getByRole('heading', { name: /Kamu boleh bercerita\./ })).toBeInViewport();
  await page.getByRole('navigation', { name: 'Navigasi utama' }).getByRole('link', { name: 'Cara Kerja' }).click();
  await expect(page).toHaveURL(/#cara-kerja$/);
});

test('navigasi seluler: drawer terbuka, memuat semua tautan, dan ditutup dengan Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/tentang');
  const open = page.getByRole('button', { name: 'Buka menu' });
  await open.click();
  const drawer = page.getByRole('navigation', { name: 'Menu seluler' });
  await expect(drawer).toBeVisible();
  for (const name of ['Beranda', 'SAVORA Play', 'SAVORA Protect', 'Ruang Aman', 'Cara Kerja', 'Unduh', 'Portal institusi', 'Buka App']) {
    await expect(drawer.getByRole('link', { name: new RegExp(name) }).first()).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
});

test('FAQ: akordeon membuka satu jawaban dan jawaban mengikuti status prototipe', async ({ page }) => {
  await page.goto('/tentang');
  const item = page.getByText('Apakah SAVORA sudah beroperasi secara resmi?');
  await item.click();
  await expect(page.getByText(/Belum\. SAVORA adalah prototipe tanpa kemitraan/)).toBeVisible();
});

test('pratinjau Safe Space fiktif: dukungan hanya contoh dan tidak mengirim apa pun', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const requests: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') requests.push(request.url()); });
  await page.goto('/tentang');
  const button = page.getByRole('button', { name: /Kamu tidak sendiri/ });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/tidak ada yang dikirim/)).toBeVisible();
  expect(requests).toEqual([]);
});

test('semua pengalaman punya halaman pratinjau tanpa memberi akses', async ({ page }) => {
  for (const slug of ['play', 'connect', 'rise', 'school', 'protect']) {
    const response = await page.goto(`/jelajah/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('SAVORA');
    await expect(page.getByText(/tidak memberi akses apa pun/)).toBeVisible();
  }
  expect((await page.goto('/jelajah/admin'))?.status()).toBe(404);
});

test('mulai lama diarahkan ke daftar persiapan tanpa pilihan peran', async ({ page }) => {
  await page.goto('/mulai?akun=sekolah');
  await expect(page).toHaveURL(/\/persiapan$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Yang perlu disiapkan' })).toBeVisible();
  for (const name of ['Siswa SD (kelas 1–6)', 'Siswa SMP dan SMA', 'Di komputer kelas', 'Guru dan staf sekolah']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible();
  }
  await expect(page.getByRole('link', { name: /Pelajar|Lembaga berwenang/ })).toHaveCount(0);
});

test('halaman info dan tautan footer bekerja', async ({ page }) => {
  for (const [link, url, heading] of [
    ['Privasi', /\/privasi$/, 'Datamu, dan siapa yang bisa melihatnya'],
    ['Ketentuan dan pedoman', /\/ketentuan$/, 'Aturan main di SAVORA'],
    ['Untuk orang tua', /\/orang-tua$/, 'Yang perlu Bapak/Ibu ketahui'],
    ['Yang perlu disiapkan', /\/persiapan$/, 'Yang perlu disiapkan'],
  ] as const) {
    await page.goto('/tentang');
    await page.getByRole('contentinfo').getByRole('link', { name: link, exact: true }).click();
    await expect(page).toHaveURL(url);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
  await page.goto('/kebijakan');
  await expect(page).toHaveURL(/\/ketentuan$/);
  await expect(page.getByRole('heading', { name: 'Pedoman Safe Space' })).toBeVisible();
});
