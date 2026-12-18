import { sdLessons, type SdLesson } from './sd-lessons';
import { smpLessonById } from './smp-content';
import { smaLessonById } from './sma-content';

export type DuelLevel = 'sd' | 'smp' | 'sma';
export const duelPaths = { sd: '/sd/app/tanding', smp: '/smp/app/tanding', sma: '/sma/app/tanding' } as const;

// Mirrors private.duel_tier (migration 42): the higher the tier, the smaller the gain and the bigger the loss.
export const duelTiers = [
  { name: 'Perunggu', min: 0, gain: 30, loss: 5 },
  { name: 'Perak', min: 200, gain: 25, loss: 10 },
  { name: 'Emas', min: 500, gain: 20, loss: 15 },
  { name: 'Platinum', min: 900, gain: 15, loss: 20 },
  { name: 'Berlian', min: 1400, gain: 10, loss: 25 },
] as const;

export function duelTier(points: number) {
  return [...duelTiers].reverse().find((t) => points >= t.min) ?? duelTiers[0];
}

// Question text lives in code; the database only stores which question (quiz id, 0-based index) and its key.
// The correct option is never returned here, so pages cannot leak it.
export function duelQuestion(level: DuelLevel, quiz: string, i: number) {
  const lesson = level === 'sd' ? (sdLessons as Record<string, SdLesson | undefined>)[quiz] : level === 'smp' ? smpLessonById(quiz) : smaLessonById(quiz);
  const q = lesson?.questions[i];
  if (!q) return null;
  const intro = lesson && 'quizIntro' in lesson ? lesson.quizIntro : undefined;
  return { subject: lesson.subject, question: q.question, options: [...q.options] as string[], intro };
}
