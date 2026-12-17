import { areas, statements, type AreaKey } from './content';

// Mirrors public.save_interest_profile: statement i belongs to area i % 6 and each answer is 1-4.
export function scoreAnswers(answers: readonly number[]): number[] | null {
  if (answers.length !== statements.length || answers.some((a) => !Number.isInteger(a) || a < 1 || a > 4)) return null;
  const scores = [0, 0, 0, 0, 0, 0];
  answers.forEach((answer, index) => { scores[index % 6] += answer; });
  return scores;
}

export function topAreas(scores: readonly number[], count = 2): { key: AreaKey; name: string; text: string; score: number }[] {
  return areas
    .map((area, index) => ({ ...area, score: scores[index] ?? 0 }))
    .sort((a, b) => b.score - a.score || areas.findIndex((x) => x.key === a.key) - areas.findIndex((x) => x.key === b.key))
    .slice(0, count);
}
