'use client';

import { useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { Sticker, type StickerName } from '@/components/student-app/kids';
import { gradesFor, levelNames, levelOrder, type Level } from '@/lib/auth/levels';
import { SubmitButton } from './submit-button';
import o from './onboard.module.css';

const blurb: Record<Level, string> = {
  sd: 'Belajar sambil main seru',
  smp: 'Makin paham & berkembang',
  sma: 'Kejar target & masa depan',
};
const icon: Record<Level, StickerName> = { sd: 'book', smp: 'globe', sma: 'medal' };

// Level as big cards, then the grades of that level as chips. Choosing is only a form value:
// the server checks the grade against the level again.
export function LevelGradePicker({ action, method, levelName = 'jenjang', gradeName = 'grade', initialLevel = null, initialGrade = null, submit, pending = 'Sebentar, ya…' }: {
  action: string | ((formData: FormData) => void); method?: 'get'; levelName?: string; gradeName?: string;
  initialLevel?: Level | null; initialGrade?: string | null; submit: string; pending?: string;
}) {
  const [level, setLevel] = useState<Level | null>(initialLevel);
  const [grade, setGrade] = useState<string | null>(initialGrade);
  const [error, setError] = useState('');

  function check(event: React.FormEvent<HTMLFormElement>) {
    const problem = !level ? 'Pilih jenjangmu dulu, ya.' : !grade ? 'Tinggal pilih kelasmu.' : '';
    if (problem) { event.preventDefault(); setError(problem); }
  }

  return (
    <form action={action} method={method} onSubmit={check} className={o.body} noValidate>
      <fieldset className={o.choices}>
        <legend className={o.srOnly}>Jenjang</legend>
        {levelOrder.map((id) => {
          const on = level === id;
          return (
            <label key={id} className={`${o.choice} ${on ? o.choiceOn : ''}`}>
              <input type="radio" name={levelName} value={id} checked={on}
                onChange={() => { setLevel(id); setGrade(id === initialLevel ? initialGrade : null); setError(''); }} />
              <span className={o.choiceIcon} aria-hidden="true"><Sticker name={icon[id]} size={30} /></span>
              <span className={o.choiceText}><strong>{levelNames[id]}</strong><small>{blurb[id]}</small></span>
              <span className={o.choiceMark} aria-hidden="true">{on ? <Check size={16} strokeWidth={3} /> : <ChevronRight size={18} />}</span>
            </label>
          );
        })}
      </fieldset>

      {level && (
        <fieldset className={o.gradeBox}>
          <legend>Pilih kelasmu</legend>
          <div className={o.chips}>
            {gradesFor[level].map((g) => (
              <label key={g} className={`${o.chip} ${grade === g ? o.chipOn : ''}`}>
                <input type="radio" name={gradeName} value={g} aria-label={`Kelas ${g}`} checked={grade === g}
                  onChange={() => { setGrade(g); setError(''); }} />
                <span aria-hidden="true">{g}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && <p className={o.error} role="alert">{error}</p>}
      <div className={o.actions}>
        {method === 'get'
          ? <button type="submit" className={o.primary}>{submit}</button>
          : <SubmitButton pending={pending} className={o.primary}>{submit}</SubmitButton>}
      </div>
    </form>
  );
}
