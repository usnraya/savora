import { randomBytes } from 'node:crypto';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { doorFor, signIn } from './helpers/sign-in';
import { verifyStaffMfa } from './helpers/totp';

// Every save action in the school portal, end to end into the student app, on the demo database.
// It writes fictional data (one imported student who activates, a program, a task, a case note), then
// archives or ends what it created. Opt in with RUN_WRITE_TESTS=1 so ordinary runs never write.
test.skip(!process.env.RUN_WRITE_TESTS, 'Uji aksi simpan hanya dijalankan dengan RUN_WRITE_TESTS=1.');
test.skip(!process.env.DEMO_GURU_BK_EMAIL || !process.env.DEMO_GURU_BK_TOTP_SECRET, 'Akun demo sekolah belum disiapkan.');
test.setTimeout(600_000);
test.use({ actionTimeout: 30_000 });

const suffix = Date.now().toString().slice(-6);
const code = `UJ${suffix}`;
const nickname = `Uji${suffix}`;
const program = `Program uji ${suffix}`;
const task = `Tugas uji ${suffix}`;
const jakarta = (days: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() + days * 86_400_000));

async function ok(page: Page, text: string | RegExp) {
  await expect(page.getByRole('status').filter({ hasText: text }).first()).toBeVisible({ timeout: 30_000 });
}
const studentRow = (page: Page): Locator => page.getByRole('row').filter({ hasText: nickname });

test('semua aksi simpan portal sekolah sampai ke aplikasi siswa', async ({ browser }) => {
  const staff = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await signIn(staff, doorFor('GURU_BK'), process.env.DEMO_GURU_BK_EMAIL ?? '', process.env.DEMO_GURU_BK_PASSWORD ?? '');
  await staff.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });
  await verifyStaffMfa(staff, '/sekolah/akun-siswa');

  await test.step('kebijakan login tersimpan tanpa mengubah pilihan', async () => {
    await staff.goto('/sekolah/akun-siswa/kebijakan');
    const panel = staff.locator('section', { has: staff.getByRole('heading', { name: 'Cara masuk SMA' }) });
    const before = await panel.getByRole('checkbox').evaluateAll((boxes) => boxes.map((b) => (b as HTMLInputElement).checked));
    await panel.getByRole('button', { name: 'Simpan kebijakan SMA' }).click();
    await ok(staff, 'Kebijakan login tersimpan');
    const after = await staff.locator('section', { has: staff.getByRole('heading', { name: 'Cara masuk SMA' }) })
      .getByRole('checkbox').evaluateAll((boxes) => boxes.map((b) => (b as HTMLInputElement).checked));
    expect(after).toEqual(before);
  });

  await test.step('impor satu siswa fiktif: pratinjau lalu simpan', async () => {
    await staff.goto('/sekolah/akun-siswa/impor');
    const csv = `kode_siswa,nama_panggilan,jenjang,kelas,tahun_ajaran,email_sekolah\n${code},${nickname},SMA,10A,2026/2027,\n`;
    await staff.locator('input[type="file"]').setInputFiles({ name: 'uji.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
    await staff.getByRole('button', { name: 'Pratinjau' }).click();
    await expect(staff.getByRole('heading', { name: 'Pratinjau, belum disimpan' })).toBeVisible({ timeout: 30_000 });
    await expect(staff.getByRole('row').filter({ hasText: code })).toContainText('Baru');
    await staff.getByRole('checkbox', { name: /Proses persetujuan/ }).check();
    await staff.getByRole('button', { name: 'Konfirmasi dan simpan' }).click();
    await expect(staff.getByRole('heading', { name: 'Impor tersimpan' })).toBeVisible({ timeout: 30_000 });
  });

  let activation = '';
  await test.step('daftar siswa: persetujuan, kode aktivasi, batalkan, terbitkan lagi', async () => {
    await staff.goto('/sekolah/akun-siswa');
    await expect(studentRow(staff)).toContainText('Belum aktif');
    await expect(studentRow(staff)).toContainText(code);
    await studentRow(staff).getByRole('button', { name: 'Tarik' }).click();
    await ok(staff, 'Persetujuan dicatat');
    await expect(studentRow(staff)).toContainText('Tertunda');
    await studentRow(staff).getByRole('button', { name: 'Catat selesai' }).click();
    await ok(staff, 'Persetujuan dicatat');
    await expect(studentRow(staff)).toContainText('Selesai');

    await studentRow(staff).getByRole('button', { name: 'Kode aktivasi' }).click();
    await expect(studentRow(staff).getByRole('status')).toContainText('Kode aktivasi:', { timeout: 30_000 });
    const first = (await studentRow(staff).getByRole('status').locator('code').textContent()) ?? '';
    expect(first.length).toBeGreaterThan(5);
    await staff.goto('/sekolah/akun-siswa');
    await studentRow(staff).getByRole('button', { name: 'Batalkan' }).click();
    await ok(staff, 'Kode dibatalkan');

    // The cancelled code no longer works for the student.
    const probe = await (await browser.newContext()).newPage();
    await probe.goto('/aktivasi/nama-pengguna');
    await probe.getByLabel('Kode aktivasi').fill(first);
    await probe.getByRole('button', { name: 'Lanjutkan' }).click();
    await expect(probe.getByRole('alert')).toBeVisible({ timeout: 30_000 });
    await probe.context().close();

    await studentRow(staff).getByRole('button', { name: 'Kode aktivasi' }).click();
    await expect(studentRow(staff).getByRole('status')).toContainText('Kode aktivasi:', { timeout: 30_000 });
    activation = (await studentRow(staff).getByRole('status').locator('code').textContent()) ?? '';
    expect(activation).not.toBe(first);
  });

  await test.step('program dan tugas terbit', async () => {
    await staff.goto('/sekolah/akun-siswa/fitur');
    const programForm = staff.locator('form', { has: staff.getByRole('button', { name: 'Terbitkan program' }) });
    await programForm.getByLabel('Judul').fill(program);
    await programForm.getByLabel('Keterangan (opsional)').fill('Kegiatan fiktif untuk uji otomatis.');
    await programForm.getByLabel('Untuk').selectOption('sma');
    await programForm.getByRole('button', { name: 'Terbitkan program' }).click();
    await ok(staff, 'Program terbit');
    await expect(staff.getByText(program).first()).toBeVisible();

    const taskForm = staff.locator('form', { has: staff.getByRole('button', { name: 'Kirim tugas' }) });
    await taskForm.getByLabel('Kelas').selectOption({ label: (await taskForm.getByLabel('Kelas').locator('option', { hasText: '10A · SMA' }).first().textContent()) ?? '' });
    await taskForm.getByLabel('Batas waktu').fill(jakarta(3));
    await taskForm.getByLabel('Judul').fill(task);
    await taskForm.getByRole('button', { name: 'Kirim tugas' }).click();
    await ok(staff, 'Tugas terkirim');
    await expect(staff.getByRole('listitem').filter({ hasText: task })).toContainText('0 dari');
  });

  await test.step('undang staf lalu batalkan kodenya', async () => {
    await staff.goto('/sekolah/akun-siswa/staf');
    const pending = staff.getByRole('listitem').filter({ hasText: /^Guru BK · berlaku/ });
    const before = await pending.count();
    await staff.getByRole('radio', { name: /^Guru BK/ }).check();
    await staff.getByRole('button', { name: 'Buat kode staf' }).click();
    await expect(staff.getByRole('status').filter({ hasText: 'Kode staf:' })).toBeVisible({ timeout: 30_000 });
    await staff.goto('/sekolah/akun-siswa/staf');
    await expect(pending).toHaveCount(before + 1);
    // Revoke only when this test's code is the only open counselor code, so nothing else is touched.
    if (before === 0) {
      await pending.getByRole('button', { name: 'Batalkan' }).click();
      await ok(staff, 'Kode staf dibatalkan');
      await expect(pending).toHaveCount(0);
    }
  });

  const student = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await test.step('siswa mengaktifkan akun dengan kode dari sekolah', async () => {
    await student.goto('/aktivasi/nama-pengguna');
    await student.getByLabel('Kode aktivasi').fill(activation);
    await student.getByRole('button', { name: 'Lanjutkan' }).click();
    await expect(student.getByRole('heading', { name: 'Buat kata sandimu' })).toBeVisible({ timeout: 30_000 });
    const password = `Uji-${randomBytes(9).toString('base64url')}`;
    await student.getByLabel('Kata sandi baru', { exact: true }).fill(password);
    await student.getByLabel('Ketik ulang kata sandi', { exact: true }).fill(password);
    await student.getByRole('button', { name: 'Aktifkan akun' }).click();
    await student.waitForURL((url) => !url.pathname.startsWith('/aktivasi'), { timeout: 60_000 });
    expect(new URL(student.url()).pathname).not.toBe('/masuk');
  });

  await test.step('Sekolahku siswa: program, tugas, tandai selesai, BK', async () => {
    await student.goto('/sma/app/sekolah');
    await expect(student.getByRole('heading', { name: program })).toBeVisible({ timeout: 30_000 });
    await expect(student.getByText(task).first()).toBeVisible();
    await student.getByRole('button', { name: `Tandai selesai: ${task}` }).click();
    await expect(student.getByText('Tugas ditandai selesai')).toBeVisible({ timeout: 30_000 });
    await expect(student.getByRole('button', { name: `Batalkan tanda selesai: ${task}` })).toBeVisible();

    const ask = student.getByRole('button', { name: 'Minta waktu dengan guru BK' });
    if (await ask.count()) {
      await student.locator('input[name="topik"]').first().check();
      await student.locator('input[name="waktu"]').first().check();
      await ask.click();
      await expect(student.getByText(/Permintaanmu terkirim ke guru BK|Sekolahmu belum punya guru BK/)).toBeVisible({ timeout: 30_000 });
      const cancel = student.getByRole('button', { name: 'Batalkan permintaan' });
      if (await cancel.count()) {
        await cancel.click();
        await expect(student.getByText('Permintaan BK dibatalkan')).toBeVisible({ timeout: 30_000 });
      }
    }
  });

  await test.step('staf melihat hitungan selesai lalu mengarsipkan', async () => {
    await staff.goto('/sekolah/akun-siswa/fitur');
    await expect(staff.getByRole('listitem').filter({ hasText: task })).toContainText('1 dari');
    await staff.getByRole('listitem').filter({ hasText: program }).getByRole('button', { name: 'Arsipkan' }).click();
    await ok(staff, 'Program diarsipkan');
    await staff.getByRole('listitem').filter({ hasText: task }).getByRole('button', { name: 'Arsipkan' }).click();
    await ok(staff, 'Tugas diarsipkan');
    await expect(staff.getByText(program)).toHaveCount(0);
    await expect(staff.getByText(task)).toHaveCount(0);
    await student.goto('/sma/app/sekolah');
    await expect(student.getByRole('heading', { name: 'Program sekolah' })).toBeVisible({ timeout: 30_000 });
    await expect(student.getByText(program)).toHaveCount(0);
    await expect(student.getByText(task)).toHaveCount(0);
  });

  await test.step('akhiri keanggotaan: sesi siswa sekolah dicabut', async () => {
    await staff.goto('/sekolah/akun-siswa');
    await expect(studentRow(staff)).toContainText('Aktif');
    await studentRow(staff).getByText('Akhiri', { exact: true }).click();
    await studentRow(staff).getByLabel(/Alasan/).selectOption('keluar');
    await studentRow(staff).getByRole('checkbox').check();
    await studentRow(staff).getByRole('button', { name: 'Akhiri keanggotaan' }).click();
    await ok(staff, 'Keanggotaan diakhiri');
    await expect(studentRow(staff)).toContainText('Keanggotaan berakhir');
    // The account belongs to the school, so ending the membership signs the student out everywhere.
    await student.goto('/sma/app/sekolah');
    await expect(student.getByRole('heading', { level: 1, name: 'Senang ketemu lagi!' })).toBeVisible({ timeout: 30_000 });
    await expect(student.getByText(program)).toHaveCount(0);
  });
});

test('kasus sekolah: catatan, risiko, status, rujukan', async ({ browser }) => {
  const staff = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await signIn(staff, doorFor('GURU_BK'), process.env.DEMO_GURU_BK_EMAIL ?? '', process.env.DEMO_GURU_BK_PASSWORD ?? '');
  await staff.waitForURL((url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/masuk'), { timeout: 60_000 });

  await test.step('kasus: catatan, risiko, status, rujukan', async () => {
    const open = async () => {
      await staff.goto('/sekolah/kasus');
      await staff.getByRole('row').filter({ hasText: 'SAV-DEMO-000011' }).getByRole('link', { name: 'Buka kasus' }).click();
      await expect(staff.getByRole('heading', { level: 1, name: 'SAV-DEMO-000011' })).toBeVisible({ timeout: 30_000 });
    };
    const saved = async () => {
      await expect(staff).toHaveURL(/\/sekolah\/kasus\?pesan=tersimpan/, { timeout: 30_000 });
      await ok(staff, 'Perubahan tersimpan');
    };
    const status = async (value: string) => {
      await open();
      await staff.getByText('Ubah status', { exact: true }).click();
      await staff.getByLabel('Status baru').selectOption(value);
      await staff.getByLabel(/Alasan internal/).fill('Uji otomatis dengan data fiktif.');
      await staff.getByRole('button', { name: 'Simpan status' }).click();
      await saved();
    };

    await open();
    await staff.getByText('Catatan internal', { exact: true }).click();
    await staff.getByLabel('Catatan (tidak terlihat pelajar)').fill('Catatan uji otomatis (fiktif).');
    await staff.getByRole('button', { name: 'Simpan catatan' }).click();
    await saved();

    await open();
    await staff.getByText('Penilaian risiko', { exact: true }).click();
    await staff.getByLabel('Tingkat risiko').selectOption('medium');
    await staff.getByLabel(/Dasar penilaian/).fill('Uji otomatis: penilaian tetap sedang.');
    await staff.getByRole('button', { name: 'Simpan penilaian' }).click();
    await saved();

    // Waiting for action raises the sidebar count; the list marks the change.
    await status('action_required');
    await staff.goto('/sekolah/kasus?tab=perlu-tindakan');
    await expect(staff.getByRole('row').filter({ hasText: 'SAV-DEMO-000011' })).toBeVisible();
    await expect(staff.getByRole('navigation', { name: 'Navigasi sekolah' }).getByRole('link', { name: /Laporan kasus/ })).toContainText(/\d/);
    await status('in_progress');

    await open();
    await staff.getByText('Rujuk ke Pusat Perlindungan Anak (simulasi)').click();
    await staff.getByLabel(/Alasan rujukan/).fill('Uji otomatis: rujukan simulasi dengan data fiktif.');
    await staff.getByRole('button', { name: 'Rujuk kasus' }).click();
    // Each demo case may be referred only once. A first referral is saved and listed under Dirujuk;
    // a repeat is refused by the database with a clear message (the first referral stays).
    await expect(staff).toHaveURL(/\/sekolah\/kasus\?pesan=(tersimpan|sudah-dirujuk)/, { timeout: 30_000 });
    if (staff.url().includes('pesan=tersimpan')) {
      await ok(staff, 'Perubahan tersimpan');
      await staff.goto('/sekolah/kasus?tab=rujukan');
      await expect(staff.getByRole('row').filter({ hasText: 'SAV-DEMO-000011' })).toContainText('Dirujuk');
      // Back to the school's own follow-up, as before the test.
      await status('in_progress');
    } else {
      await expect(staff.getByRole('alert').filter({ hasText: 'sudah pernah dirujuk' })).toBeVisible();
    }
  });
});
