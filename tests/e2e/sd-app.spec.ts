import { expect, test, type Page } from '@playwright/test';
import { signIn } from './helpers/sign-in';
import { ensurePlayed, playDuel } from './helpers/duel';

const paths = ['/sd/app', '/sd/app/belajar', '/sd/app/belajar/ipa', '/sd/app/belajar/ipa/kuis', '/sd/app/bermain/kuis-kilat', '/sd/app/bermain/aman-atau-tidak', '/sd/app/bermain', '/sd/app/prestasi', '/sd/app/profil', '/sd/app/tanding', '/sd/app/bantuan', '/sd/app/lapor', '/sd/app/lapor/11111111-1111-4111-8111-111111111111', '/sd/app/kabar'];

for (const path of paths) {
  test(`${path} menolak tamu tanpa sesi`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL('/masuk?jenjang=sd');
  });
}

test('/sd/dashboard tetap menolak tamu', async ({ page }) => {
  await page.goto('/sd/dashboard');
  await expect(page).toHaveURL('/akses-ditolak');
});

// Dengan akun SD demo (.env.demo.local); dilewati bila tidak ada.
const email = process.env.DEMO_SISWA_SD_EMAIL;

async function masukSd(page: Page) {
  await signIn(page, 'sd', email ?? '', process.env.DEMO_SISWA_SD_PASSWORD ?? '');
  await page.waitForURL((url) => url.pathname.startsWith('/sd/app'), { timeout: 40_000 });
}

test.describe('aplikasi SD pada ponsel', () => {
  test.skip(!email, 'Akun demo SD belum disiapkan.');
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  // Mode dev compila tiap halaman saat pertama dibuka.
  test.setTimeout(120_000);

  test('masuk langsung ke aplikasi dan semua menu bawah bekerja tanpa gulir horizontal', async ({ page }) => {
    await masukSd(page);
    await expect(page.getByRole('heading', { name: 'Siap belajar dan bertualang hari ini?' })).toBeVisible({ timeout: 30_000 });
    const nav = page.getByRole('navigation', { name: 'Menu utama' });
    for (const [name, heading] of [['Belajar', 'Belajar'], ['Bermain', 'Bermain'], ['Prestasi', 'Prestasi'], ['Profil', 'Profil'], ['Beranda', 'Siap belajar dan bertualang hari ini?']] as const) {
      const link = nav.getByRole('link', { name });
      // Indikator dev Next.js menutupi tab Beranda hanya pada mode dev; tidak ada di build produksi.
      if (name === 'Beranda') await link.dispatchEvent('click');
      else await link.click();
      await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible({ timeout: 30_000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test('Belajar: mapel kelasnya terbuka, materi lalu kuis satu per satu dengan umpan balik', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/belajar');
    await expect(page.getByText('Segera hadir')).toHaveCount(0, { timeout: 30_000 });
    // Demo account is kelas 5 (migration 36: one set of lessons per grade).
    for (const name of ['Matematika', 'Bahasa Indonesia', 'IPA', 'Keamanan digital', 'Pertemanan']) await expect(page.getByRole('link', { name: new RegExp(`^${name}`) }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /^(IPS|PPKn)/ })).toHaveCount(0);
    await page.getByRole('link', { name: /^IPA/ }).click();
    await expect(page).toHaveURL('/sd/app/belajar/ipa', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Makhluk hidup dan lingkungan' })).toBeVisible();
    await page.getByRole('link', { name: /Mulai latihan|Latihan lagi/ }).click();
    await expect(page.getByText('Soal 1 dari 5')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('group').getByRole('button').nth(1).click();
    await expect(page.getByText(/Belum tepat, jawabannya [A-C]/)).toBeVisible();
    for (let i = 0; i < 4; i++) {
      await page.getByRole('button', { name: 'Soal berikutnya' }).click();
      await page.getByRole('group').getByRole('button').first().click();
    }
    await page.getByRole('button', { name: 'Lihat hasil' }).click();
    await expect(page.getByRole('heading', { name: /Ayo coba lagi|Kerja bagus/ })).toBeVisible();
    await expect(page.getByText('Coba ulangi supaya semua benar', { exact: false })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Bermain: Kuis Kilat dan Aman atau Tidak bisa dimainkan sampai selesai', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/bermain/aman-atau-tidak');
    await page.getByRole('button', { name: 'Mulai' }).click();
    for (let i = 0; i < 12; i++) {
      await page.getByRole('button', { name: 'Tidak aman' }).click();
      await page.getByRole('button', { name: /Kartu berikutnya|Lihat hasil/ }).click();
    }
    await expect(page.getByText('dari 12 tepat')).toBeVisible();
    await page.goto('/sd/app/bermain/kuis-kilat');
    await page.getByRole('button', { name: 'Mulai' }).click();
    for (let i = 0; i < 5; i++) {
      await page.getByRole('group').getByRole('button').first().click();
      await page.getByRole('button', { name: /Soal berikutnya|Lihat hasil/ }).click();
    }
    await expect(page.getByText(/dari 5 benar/)).toBeVisible();
    await expect(page.getByText('tidak ada XP', { exact: false })).toBeVisible();
  });

  test('Profil: tulis nama sendiri (kata kasar ditolak), lalu tampil di Rank', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/profil');
    const form = page.getByRole('form', { name: 'Ganti nama di Rank' });
    await expect(form).toBeVisible({ timeout: 30_000 });
    await form.getByLabel('Nama panggilanmu').fill('Si G0bl0k');
    await form.getByRole('button', { name: 'Simpan nama' }).click();
    await expect(page.getByText(/tidak boleh dipakai/)).toBeVisible({ timeout: 30_000 });
    await form.getByLabel('Nama panggilanmu').fill('Bintang Kecil 7');
    await form.getByRole('radio', { name: 'Rubah' }).check();
    await form.getByRole('button', { name: 'Simpan nama' }).click();
    await expect(page.getByText('Perubahan tersimpan.')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('Bintang Kecil 7').first()).toBeVisible();
    await page.screenshot({ path: 'C:/Users/putur/AppData/Local/Temp/claude/s/307467033997/scratchpad/profil-nama.png', fullPage: true });
    await ensurePlayed(page, '/sd/app/tanding');
    await page.goto('/sd/app/prestasi?tab=rank');
    await expect(page.locator('ol li').filter({ hasText: 'Bintang Kecil 7' })).toHaveCount(1, { timeout: 30_000 });
  });

  test('Tanding: tantang pemain, jawab 5 soal, hasil dan poin tampil', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/prestasi?tab=rank');
    await page.getByRole('link', { name: 'Tanding sekarang' }).click();
    await expect(page).toHaveURL('/sd/app/tanding', { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Aturan poin' })).toBeVisible();
    await expect(page.getByRole('rowheader', { name: 'Berlian' })).toBeVisible();
    if (await playDuel(page, '/sd/app/tanding')) {
      await expect(page.getByRole('heading', { name: 'Riwayat tanding' }).locator('..').getByRole('listitem').first()).toContainText(/skormu \d\/5/);
    } else {
      await expect(page.getByText(/Istirahat dulu/)).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Bermain dan Prestasi: tab, tantangan, badge, dan rank kelas', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/bermain?tab=tantangan');
    await expect(page.getByRole('heading', { name: 'Tantangan pilihan' })).toBeVisible({ timeout: 30_000 });
    await page.goto('/sd/app/bermain?tab=permainan');
    await expect(page.getByRole('link', { name: /Kuis Kilat/ })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Turnamen|Segera hadir/)).toHaveCount(0);
    await page.goto('/sd/app/prestasi?tab=badge');
    await expect(page.getByRole('list', { name: 'Semua badge' })).toBeVisible({ timeout: 30_000 });
    await ensurePlayed(page, '/sd/app/tanding');
    await page.goto('/sd/app/prestasi?tab=rank');
    const scopes = page.getByRole('navigation', { name: 'Wilayah rank' });
    await expect(scopes).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/dari \d+ pemain kelas 5/)).toBeVisible();
    await expect(page.getByRole('list', { name: 'Tiga besar' })).toBeVisible();
    await expect(page.locator('ol li').filter({ hasText: '(kamu)' })).toHaveCount(1);
    await scopes.getByRole('link', { name: 'Nasional' }).click();
    await expect(page.getByText(/di Indonesia ·/)).toBeVisible({ timeout: 30_000 });
    const rows = page.locator('ol li');
    expect(await rows.count()).toBeLessThanOrEqual(11);
    await page.getByRole('link', { name: /Lihat lebih banyak/ }).click();
    await expect(page.getByRole('link', { name: /Tampilkan lebih sedikit/ })).toBeVisible({ timeout: 30_000 });
    expect(await rows.count()).toBeGreaterThan(11);
    await expect(page.getByText(/SMP|SMA/)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });

  test('Bantuan: semua tautan dan tombol membuka halaman yang benar', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/bantuan');
    await expect(page.getByRole('heading', { name: 'Kamu tidak sendirian.' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Safe Space .*kelas 7 ke atas/)).toBeVisible();
    for (const name of ['Cara minta bantuan', 'Orang dewasa tepercaya', 'Belajar aman bersama']) await expect(page.getByRole('heading', { name })).toBeVisible();
    // Every safety lesson link opens real material for this grade.
    const lessons = page.getByRole('region', { name: 'Belajar aman bersama' }).getByRole('link');
    const hrefs = await lessons.evaluateAll((els) => els.map((el) => el.getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      await page.goto(href ?? '');
      await expect(page.getByRole('link', { name: /Mulai latihan|Latihan lagi/ })).toBeVisible({ timeout: 30_000 });
    }
    await page.goto('/sd/app/bantuan');
    await page.getByRole('link', { name: 'Lihat laporanku' }).click();
    await expect(page).toHaveURL(/\/sd\/app\/lapor#laporanku$/, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Laporanmu' })).toBeVisible();
    await page.goto('/sd/app/bantuan');
    await page.getByRole('link', { name: /Mulai melapor/ }).click();
    await expect(page.getByRole('group', { name: /Apa yang terjadi\?/ })).toBeVisible({ timeout: 30_000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('Lapor Bantuan: 4 langkah bergambar, kirim laporan fiktif, lalu lihat perkembangan', async ({ page }) => {
    await masukSd(page);
    await page.goto('/sd/app/lapor');
    // Without a choice the browser keeps the child on the form.
    await page.getByRole('button', { name: 'Kirim laporan' }).click();
    await expect(page).toHaveURL(/\/sd\/app\/lapor$/);
    const kind = page.getByRole('radio', { name: 'Diejek atau dikatai' });
    await page.getByText('Diejek atau dikatai').click();
    await expect(kind).toBeChecked();
    await page.getByLabel('Tulis dengan kata-katamu sendiri').fill('Laporan fiktif dari uji aplikasi SD.');
    await page.getByText('Ya, sekarang').click();
    await expect(page.getByRole('radio', { name: 'Ya, sekarang' })).toBeChecked();
    await page.getByText('Boleh hubungi orang tua atau waliku').click();
    await expect(page.getByRole('radio', { name: 'Boleh hubungi orang tua atau waliku' })).toBeChecked();
    await page.getByText('Ini tentang guru atau orang dewasa di sekolah').click();
    await expect(page.getByRole('checkbox', { name: /guru atau orang dewasa di sekolah/ })).toBeChecked();
    // Keyboard: arrow keys move between the picture choices.
    await kind.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: 'Dipukul, didorong, atau disakiti' })).toBeChecked();
    await page.getByText('Diejek atau dikatai').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Kirim laporan' }).click();
    await page.waitForURL(/\/sd\/app\/lapor\/[0-9a-f-]{36}\?pesan=terkirim$/, { timeout: 40_000 });
    await expect(page.getByRole('heading', { name: 'Laporanmu sudah tersimpan' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Perkembangan' })).toBeVisible();
    await expect(page.getByText('RAHASIA')).toHaveCount(0);
    await page.getByRole('link', { name: 'Semua laporanku' }).click();
    await expect(page.getByRole('heading', { name: 'Laporanmu' })).toBeVisible({ timeout: 30_000 });
    // At most three reports at first; "Lihat semua laporan" shows the rest and can collapse again.
    const reports = page.getByRole('region', { name: 'Laporanmu' }).getByRole('link', { name: /SAV-/ });
    await expect(reports.first()).toBeVisible();
    expect(await reports.count()).toBeLessThanOrEqual(3);
    const more = page.getByRole('link', { name: 'Lihat semua laporan' });
    if (await more.count()) {
      await more.click();
      await expect(page.getByRole('link', { name: 'Tampilkan lebih sedikit' })).toBeVisible({ timeout: 30_000 });
      expect(await reports.count()).toBeGreaterThan(3);
      await page.getByRole('link', { name: 'Tampilkan lebih sedikit' }).click();
      await expect(page.getByRole('link', { name: 'Lihat semua laporan' })).toBeVisible({ timeout: 30_000 });
      expect(await reports.count()).toBe(3);
    }
  });

  test('Kabar: lonceng di header membuka Kabar, dan saklar notifikasi ada di Profil', async ({ page }) => {
    await masukSd(page);
    const bell = page.getByRole('link', { name: /^Kabar(, \d+ baru)?$/ });
    await expect(bell).toBeVisible({ timeout: 30_000 });
    await bell.click();
    await expect(page.getByRole('heading', { name: 'Kabar', level: 1 })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('heading', { name: 'Kabar untukmu' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // After opening Kabar the bell shows no number.
    await expect(page.getByRole('link', { name: 'Kabar', exact: true })).toBeVisible({ timeout: 30_000 });
    await page.goto('/sd/app/profil');
    await expect(page.getByRole('switch', { name: 'Notifikasi kabar' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Tanya orang tuamu dulu/)).toBeVisible();
    // A tapped notification opens the SD Kabar.
    await page.goto('/app/kabar');
    await expect(page).toHaveURL(/\/sd\/app\/kabar$/);
    // One sign-in for every level: the header badge opens level and grade choice. The demo account
    // belongs to a (fictional) school, so its level is set by the school and cannot be changed here.
    await page.getByRole('link', { name: 'Jenjang SD. Ganti jenjang atau kelas' }).click();
    await expect(page).toHaveURL('/jenjang');
    await expect(page.getByRole('heading', { level: 1, name: 'Jenjang dan kelas' })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/diatur sekolah/).first()).toBeVisible();
    await expect(page.getByRole('list', { name: 'Pilih jenjang' })).toHaveCount(0);
    await page.goto('/jenjang?ke=sma');
    await expect(page.getByRole('radio')).toHaveCount(0);
  });

  test('akun lain tidak masuk aplikasi SD', async ({ page }) => {
    await signIn(page, 'smp', process.env.DEMO_SISWA_SMP_EMAIL ?? '', process.env.DEMO_SISWA_SMP_PASSWORD ?? '');
    await page.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 40_000 });
    await page.goto('/sd/app');
    await expect(page).toHaveURL('/akses-ditolak');
  });
});
