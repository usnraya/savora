import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { codeFrom } from '../components/auth/school-code-field';
import { bkPlaces, bkTimes, bkTopics, daysUntil, dueLabel } from '../lib/school/features';

const m32 = readFileSync('supabase/migrations/20261217000032_hybrid_signup.sql', 'utf8');
const m33 = readFileSync('supabase/migrations/20261217000033_school_features.sql', 'utf8');

describe('kode sekolah dari QR atau ketikan', () => {
  it('membaca kode dari tautan QR (fragmen) dan dari ketikan', () => {
    expect(codeFrom('https://savora-id.vercel.app/hubungkan-sekolah#kode=abcd-efgh-jkmn')).toBe('ABCD-EFGH-JKMN');
    expect(codeFrom('#kode=ABCDEFGHJKMN')).toBe('ABCDEFGHJKMN');
    expect(codeFrom(' abcd-efgh ')).toBe('ABCD-EFGH');
  });
  it('menolak isi QR lain', () => {
    expect(codeFrom('savora-kartu:abcdefghijklmnopqrstuvwxyz')).toBeNull();
    expect(codeFrom('https://contoh.invalid/?q=1')).toBeNull();
    expect(codeFrom('')).toBeNull();
  });
});

describe('batas waktu tugas', () => {
  const now = new Date('2026-12-17T05:00:00Z'); // 12:00 WIB
  it('dihitung dalam waktu Jakarta', () => {
    expect(daysUntil('2026-12-17', now)).toBe(0);
    expect(daysUntil('2026-12-18', now)).toBe(1);
    expect(daysUntil('2026-12-16', now)).toBe(-1);
    expect(daysUntil('2026-12-18', new Date('2026-12-17T18:00:00Z'))).toBe(0); // 01:00 WIB on the 18th
  });
  it('label ramah anak', () => {
    expect(dueLabel('2026-12-17', now)).toBe('Batas hari ini');
    expect(dueLabel('2026-12-18', now)).toBe('Batas besok');
    expect(dueLabel('2026-12-10', now)).toBe('Lewat batas waktu');
    expect(dueLabel('2026-12-24', now)).toMatch(/^Batas .*24 Desember$/);
  });
});

describe('migrasi 32: pendaftaran hybrid', () => {
  it('fungsi layanan hanya untuk service_role', () => {
    for (const fn of ['svc_self_register(', 'svc_self_register_sd(', 'svc_guardian_children(', 'svc_guardian_register_device(', 'svc_guardian_reset_pin(']) {
      expect(m32).toMatch(new RegExp(`revoke all on function[\\s\\S]*public\\.${fn.replace('(', '\\(')}`));
    }
    expect(m32).toMatch(/to service_role;/);
  });
  it('akun Google siswa tidak bisa menjadi wali, dan nama pengguna SD dibuat otomatis', () => {
    expect(m32).toContain("'guardian_is_student'");
    expect(m32).toContain('private.new_sd_username()');
    expect(m32).toMatch(/p_grade not between 1 and 6/);
  });
  it('hubungkan sekolah hanya ke sekolah sungguhan dan mengakhiri keanggotaan mandiri', () => {
    expect(m32).toMatch(/v_school\.status is distinct from 'verified' or v_school\.self_signup/);
    expect(m32).toMatch(/set status = 'ended'[\s\S]*self_signup/);
  });
  it('tabel wali tertutup dari klien', () => {
    expect(m32).toMatch(/revoke all on private\.guardian_identities, private\.guardian_children from public, anon, authenticated/);
  });
});

describe('migrasi 33: program, tugas, BK', () => {
  it('BK tanpa teks bebas: hanya pilihan tetap', () => {
    const table = m33.slice(m33.indexOf('create table private.bk_requests'), m33.indexOf('create unique index bk_requests_one_open'));
    expect(table).not.toMatch(/\b(note|message|body|text_note)\b\s+text/);
    for (const key of Object.keys(bkTopics)) expect(table).toContain(`'${key}'`);
    for (const key of Object.keys(bkTimes)) expect(table).toContain(`'${key}'`);
    for (const key of Object.keys(bkPlaces)) expect(table).toContain(`'${key}'`);
  });
  it('fungsi staf memeriksa MFA dan peran; permintaan BK hanya untuk Guru BK', () => {
    expect(m33).toMatch(/staff_update_bk[\s\S]*has_staff_role\(p_school, 'counselor'\)/);
    expect(m33).toMatch(/has_staff_role[\s\S]*private\.mfa_ok\(\)/);
    expect(m33).toMatch(/'bk', case when v_counselor/);
  });
  it('tabel baru tertutup dari klien', () => {
    expect(m33).toMatch(/foreach t in array array\['school_programs', 'class_tasks', 'task_completions', 'bk_requests'\]/);
    expect(m33).toMatch(/revoke all on private\.%I from public, anon, authenticated/);
  });
});
