// Pure PIN rule, shared by the server actions and the sign-up form (no server-only imports).
// Six digits, not all the same and not a simple run up or down.
export function pinProblem(pin: string): string | null {
  if (!/^[0-9]{6}$/.test(pin)) return 'PIN harus 6 angka.';
  if (/^(\d)\1{5}$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) {
    return 'PIN terlalu mudah ditebak. Hindari angka yang sama atau berurutan.';
  }
  return null;
}
