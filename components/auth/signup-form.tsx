'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Eye, EyeOff, MapPin, SearchX, X } from 'lucide-react';
import { pinProblem } from '@/lib/auth/pin-rules';
import { SubmitButton } from './submit-button';
import s from './signup.module.css';

export type CityOption = { code: string; name: string; province: string };

const MAX_RESULTS = 12;
const cx = (...n: (string | false | null | undefined)[]) => n.filter(Boolean).join(' ');

// Sign-up form shared by every level. Field names match the server actions: grade, city (region
// code), and for SD pin, pin2, pendamping. The server checks everything again.
export function SignupForm({ action, cities, grades, gradeLabel = 'Kelas berapa?', withPin = false, consent, submit, pending, footnote, hidden, fixedGrade }: {
  action: (formData: FormData) => void; cities: CityOption[]; grades: readonly string[]; gradeLabel?: string;
  /** Grade already chosen on an earlier step: sent as a hidden field, no grade buttons. */
  fixedGrade?: string;
  withPin?: boolean; consent?: string; submit: string; pending: string; footnote?: React.ReactNode; hidden?: Record<string, string>;
}) {
  const [grade, setGrade] = useState(fixedGrade ?? '');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [city, setCity] = useState<CityOption | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const cityInput = useRef<HTMLInputElement>(null);
  const clear = () => setError('');

  function check(event: React.FormEvent<HTMLFormElement>) {
    const weak = pinProblem(pin);
    const problem = !grade ? 'Pilih kelas dulu.'
      : !city ? 'Ketik lalu pilih kota atau kabupaten dari daftar yang muncul.'
      : withPin && pin.length < 6 ? 'Lengkapi 6 angka PIN.'
      : withPin && weak ? 'PIN terlalu mudah ditebak. Hindari angka yang sama atau berurutan.'
      : withPin && pin !== pin2 ? 'PIN ulangan belum sama. Cek lagi angkanya.'
      : consent && !agreed ? 'Centang persetujuan untuk melanjutkan.'
      : '';
    if (problem) {
      event.preventDefault();
      setError(problem);
      if (grade && !city) cityInput.current?.focus();
    }
  }

  return (
    <form action={action} onSubmit={check} className={s.form} noValidate>
      {hidden && Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {fixedGrade ? <input type="hidden" name="grade" value={fixedGrade} /> : <fieldset className={s.group}>
        <legend className={s.label}>{gradeLabel}</legend>
        <div className={s.grades}>
          {grades.map((g) => (
            <label key={g} className={s.grade}>
              <input type="radio" name="grade" value={g} aria-label={`Kelas ${g}`} checked={grade === g} onChange={() => { setGrade(g); clear(); }} />
              <small aria-hidden="true">Kelas</small>
              <strong aria-hidden="true">{g}</strong>
            </label>
          ))}
        </div>
      </fieldset>}

      <CityCombobox cities={cities} value={city} inputRef={cityInput} onChange={(c) => { setCity(c); clear(); }} />

      {withPin && <PinPair pin={pin} pin2={pin2} onPin={(v) => { setPin(v); clear(); }} onPin2={(v) => { setPin2(v); clear(); }} />}

      {consent && (
        <label className={s.consent}>
          <input type="checkbox" name="pendamping" value="ya" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); clear(); }} />
          <span>{consent}</span>
        </label>
      )}

      {error && <p className={s.error} role="alert"><CircleAlert size={16} aria-hidden="true" /> {error}</p>}

      <SubmitButton pending={pending}>{submit}</SubmitButton>
      {footnote && <p className={s.footnote}>{footnote}</p>}
    </form>
  );
}

// PIN and repeat PIN as six boxes each, with a show/hide toggle and live hints.
export function PinPair({ pin, pin2, onPin, onPin2, label = 'PIN 6 angka', repeatLabel = 'Ulangi PIN', idPrefix = '', required = false }: {
  pin: string; pin2: string; onPin: (v: string) => void; onPin2: (v: string) => void; label?: string; repeatLabel?: string; idPrefix?: string; required?: boolean;
}) {
  const [show, setShow] = useState(false);
  const weak = pin.length === 6 ? pinProblem(pin) : null;
  const pinOk = pin.length === 6 && !weak;
  const mismatch = pin.length === 6 && pin2.length === 6 && pin !== pin2;
  const matched = pinOk && pin2.length === 6 && pin === pin2;
  const id1 = `${idPrefix}pin`, id2 = `${idPrefix}pin2`;
  return (
    <>
      <div className={s.group}>
        <div className={s.labelRow}>
          <label htmlFor={id1} className={s.label}>{label}</label>
          <button type="button" className={s.eye} onClick={() => setShow(!show)} aria-pressed={show}>
            {show ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />} {show ? 'Sembunyikan' : 'Lihat'}
          </button>
        </div>
        <PinBoxes id={id1} name="pin" value={pin} show={show} required={required} state={weak ? 'error' : pinOk ? 'ok' : undefined} describedBy={`${id1}-hint`}
          onChange={(v) => { onPin(v); if (v.length === 6 && !pinProblem(v)) document.getElementById(id2)?.focus(); }} />
        <p id={`${id1}-hint`} className={cx(s.hint, weak && s.hintBad)} aria-live="polite">{weak ? 'PIN terlalu mudah. Ganti angka lain, ya.' : 'Bukan 111111 atau 123456. PIN ini rahasia, jangan kasih tahu teman.'}</p>
      </div>
      <div className={s.group}>
        <div className={s.labelRow}>
          <label htmlFor={id2} className={s.label}>{repeatLabel}</label>
          {matched && <span className={s.okTag}><CircleCheck size={14} aria-hidden="true" /> Sama</span>}
        </div>
        <PinBoxes id={id2} name="pin2" value={pin2} show={show} required={required} state={mismatch ? 'error' : matched ? 'ok' : undefined} describedBy={`${id2}-hint`} onChange={onPin2} />
        <p id={`${id2}-hint`} className={cx(s.hint, s.hintBad)} aria-live="polite">{mismatch ? 'PIN belum sama.' : ''}</p>
      </div>
    </>
  );
}

// Self-contained PIN pair for plain server forms (activation, recovery, guardian page).
export function PinFields({ label = 'Buat PIN 6 angka', idPrefix }: { label?: string; idPrefix?: string }) {
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  return <PinPair pin={pin} pin2={pin2} onPin={setPin} onPin2={setPin2} label={label} repeatLabel="Ketik ulang PIN" idPrefix={idPrefix} required />;
}

function PinBoxes({ id, name, value, show, state, describedBy, required, onChange }: {
  id: string; name: string; value: string; show: boolean; state?: 'ok' | 'error'; describedBy: string; required?: boolean; onChange: (v: string) => void;
}) {
  return (
    <div className={cx(s.pin, state === 'ok' && s.pinOk, state === 'error' && s.pinBad)}>
      <input id={id} name={name} type={show ? 'text' : 'password'} inputMode="numeric" autoComplete="new-password"
        maxLength={6} minLength={6} pattern="[0-9]{6}" required={required} value={value} aria-describedby={describedBy} aria-invalid={state === 'error'}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
      <div className={s.cells} aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={cx(s.cell, i < value.length && s.filled, i === Math.min(value.length, 5) && s.current)}>
            {value[i] ? (show ? value[i] : '•') : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

function CityCombobox({ cities, value, inputRef, onChange }: {
  cities: CityOption[]; value: CityOption | null; inputRef: React.RefObject<HTMLInputElement | null>; onChange: (c: CityOption | null) => void;
}) {
  const listId = useId();
  const [query, setQuery] = useState(value?.name ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const q = query.trim().toLowerCase();
  const results = useMemo(() => (q ? cities.filter((c) => c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q)) : []), [cities, q]);
  const shown = results.slice(0, MAX_RESULTS);
  const expanded = open && q.length > 0;

  function pick(c: CityOption) {
    onChange(c);
    setQuery(c.name);
    setOpen(false);
  }
  function type(text: string) {
    setQuery(text);
    setActive(0);
    setOpen(true);
    const exact = cities.find((c) => c.name.toLowerCase() === text.trim().toLowerCase());
    onChange(exact ?? null);
  }
  function keys(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' && shown.length) { e.preventDefault(); setOpen(true); setActive((active + 1) % shown.length); }
    else if (e.key === 'ArrowUp' && shown.length) { e.preventDefault(); setActive((active - 1 + shown.length) % shown.length); }
    else if (e.key === 'Enter' && expanded && shown[active]) { e.preventDefault(); pick(shown[active]); }
    else if (e.key === 'Escape') setOpen(false);
  }

  return (
    <div className={s.group}>
      <div className={s.labelRow}>
        <label htmlFor="city-search" className={s.label}>Kota / Kabupaten</label>
        {value && <span className={s.okTag}><CircleCheck size={14} aria-hidden="true" /> Dipilih</span>}
      </div>
      <div className={s.combo}>
        <MapPin size={16} className={s.comboIcon} aria-hidden="true" />
        <input ref={inputRef} id="city-search" type="text" role="combobox" autoComplete="off" placeholder="Ketik nama kota atau kabupaten…"
          className={cx(s.comboInput, value && s.comboOk)} value={query} aria-expanded={expanded} aria-controls={listId} aria-autocomplete="list"
          aria-activedescendant={expanded && shown[active] ? `${listId}-${active}` : undefined} aria-describedby="city-hint"
          onChange={(e) => type(e.target.value)} onKeyDown={keys} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
        {query && (
          <button type="button" className={s.clear} aria-label="Hapus pilihan daerah" onClick={() => { type(''); inputRef.current?.focus(); }}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
        <input type="hidden" name="city" value={value?.code ?? ''} />
        <ul id={listId} role="listbox" aria-label="Pilihan daerah" className={s.list} hidden={!expanded}>
          {shown.map((c, i) => (
            <li key={c.code} id={`${listId}-${i}`} role="option" aria-selected={value?.code === c.code}
              className={cx(s.option, i === active && s.optionActive)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)} onMouseEnter={() => setActive(i)}>
              <MapPin size={14} aria-hidden="true" />
              <span><strong>{c.name}</strong><small>{c.province}</small></span>
              {value?.code === c.code && <CircleCheck size={16} className={s.optionCheck} aria-hidden="true" />}
            </li>
          ))}
          {expanded && results.length === 0 && (
            <li className={s.empty} role="presentation"><SearchX size={20} aria-hidden="true" /> &ldquo;{query.trim()}&rdquo; belum ada di daftar. Coba ejaan lain atau kota terdekat.</li>
          )}
          {results.length > MAX_RESULTS && <li className={s.more} role="presentation">Menampilkan {MAX_RESULTS} dari {results.length} hasil. Ketik lebih lengkap.</li>}
        </ul>
      </div>
      <p id="city-hint" className={s.hint}>Cukup daerahnya, bukan alamat. Tidak ditampilkan ke orang lain.</p>
    </div>
  );
}
