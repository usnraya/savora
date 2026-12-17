// Rank names: an animal (avatar) from a fixed list plus a name the student types. The database
// re-checks everything (length, characters, digits, blocked words, uniqueness).
export const rankAnimals = ['rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus'] as const;
export type RankName = { pseudonym: string; avatar: (typeof rankAnimals)[number]; chosen: boolean };
export const animalLabel = (a: string) => a.charAt(0).toUpperCase() + a.slice(1);
export const tidyName = (v: string) => v.replace(/\s+/g, ' ').trim();
export const namePattern = '[A-Za-z0-9 ]{3,16}';
export function nameProblem(v: string): string | null {
  if (!/^[A-Za-z0-9 ]{3,16}$/.test(v)) return 'format';
  if (v.replace(/[^0-9]/g, '').length > 3) return 'angka';
  return null;
}
