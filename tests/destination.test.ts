import { describe, expect, it } from 'vitest';
import { destinationFor, parseStudentState } from '../lib/auth/destination';

describe('pengalihan setelah masuk', () => {
  it('membuka beranda sesuai jenjang tanpa memilih jenjang', () => {
    expect(destinationFor(['student_sd'], 'active')).toBe('/play');
    expect(destinationFor(['student_smp'], 'active')).toBe('/connect');
    expect(destinationFor(['student_sma'], 'legacy')).toBe('/rise');
    expect(destinationFor(['school'], 'no_account')).toBe('/sekolah/dashboard');
    expect(destinationFor(['government'], 'no_account')).toBe('/pemerintah/dashboard');
  });

  it('menahan akses kelas untuk status tertunda, ganda, ditangguhkan, atau belum disetujui', () => {
    for (const state of ['suspended', 'pending', 'no_membership', 'multiple', 'school_unverified', 'consent_pending'] as const) {
      expect(destinationFor(['student_smp'], state)).toBe('/status');
    }
  });

  it('jenjang tidak dikenal atau tanpa peran membuka /status, peran ganda membuka /akun', () => {
    expect(destinationFor([], 'active')).toBe('/status');
    expect(destinationFor(['student_admin'], 'active')).toBe('/status');
    expect(destinationFor(['student_smp', 'school'], 'legacy')).toBe('/akun');
  });

  it('membaca status server secara ketat', () => {
    expect(parseStudentState({ state: 'active', level: 'smp' })).toBe('active');
    expect(parseStudentState({ state: 'admin' })).toBe('no_account');
    expect(parseStudentState(null)).toBe('no_account');
  });
});
