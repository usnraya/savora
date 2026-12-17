import { Atom, BookOpenText, FlaskConical, HeartHandshake, Languages, LockKeyhole, PenLine, ShieldCheck, Sigma, SquareFunction, TestTubes, UsersRound, type LucideIcon } from 'lucide-react';
import type { SmpQuizId } from '@/lib/learning/smp-content';
import type { SmaQuizId } from '@/lib/learning/sma-content';
import styles from './teen.module.css';

// How each lesson looks: a calm, subject-specific icon and colour, and where it is listed.
type Tone = 't_blue' | 't_orange' | 't_green' | 't_purple' | 't_teal' | 't_pink' | 't_indigo' | 't_sand';
type Meta = { Icon: LucideIcon; tone: Tone; group: 'mapel' | 'hidup' };
export type LessonId = SmpQuizId | SmaQuizId;

export const lessonMeta: Record<LessonId, Meta> = {
  'smp-matematika': { Icon: Sigma, tone: 't_blue', group: 'mapel' },
  'smp-bahasa-indonesia': { Icon: BookOpenText, tone: 't_orange', group: 'mapel' },
  'smp-ipa': { Icon: FlaskConical, tone: 't_green', group: 'mapel' },
  'smp-bahasa-inggris': { Icon: Languages, tone: 't_purple', group: 'mapel' },
  'smp-keamanan-digital': { Icon: ShieldCheck, tone: 't_teal', group: 'hidup' },
  'smp-empati': { Icon: HeartHandshake, tone: 't_pink', group: 'hidup' },
  'sma-matematika': { Icon: SquareFunction, tone: 't_blue', group: 'mapel' },
  'sma-fisika': { Icon: Atom, tone: 't_orange', group: 'mapel' },
  'sma-kimia': { Icon: TestTubes, tone: 't_green', group: 'mapel' },
  'sma-bahasa-indonesia': { Icon: PenLine, tone: 't_indigo', group: 'mapel' },
  'sma-bahasa-inggris': { Icon: Languages, tone: 't_purple', group: 'mapel' },
  'sma-keamanan-digital': { Icon: LockKeyhole, tone: 't_teal', group: 'hidup' },
  'sma-relasi-sehat': { Icon: UsersRound, tone: 't_pink', group: 'hidup' },
};

export function LessonIcon({ id, large = false, solid = false }: { id: LessonId; large?: boolean; solid?: boolean }) {
  const { Icon, tone } = lessonMeta[id];
  return <span className={`${styles.icon} ${large ? styles.iconLg : ''} ${styles[tone]} ${solid ? styles.iconSolid : ''}`} aria-hidden="true"><Icon size={large ? 28 : 22} strokeWidth={2} /></span>;
}

// About 45 seconds a question, rounded up; shown as a rough guide only.
export const minutesFor = (questions: number) => Math.max(2, Math.ceil(questions * 0.75));

// Study Circle subject chips use the same colour as that subject in Belajar for the same level.
// IPS has no lesson yet, so it gets its own calm colour.
const topicTones: Record<'smp' | 'sma', Record<string, Tone>> = {
  smp: { matematika: 't_blue', bahasa_indonesia: 't_orange', ipa: 't_green', bahasa_inggris: 't_purple', ips: 't_sand' },
  sma: { matematika: 't_blue', bahasa_indonesia: 't_indigo', ipa: 't_green', bahasa_inggris: 't_purple', ips: 't_sand' },
};
export const topicTone = (type: 'smp' | 'sma', topic: string): string => styles[topicTones[type][topic] ?? 't_blue'];
