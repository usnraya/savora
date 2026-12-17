'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Eye, EyeOff, MapPin, SearchX, X } from 'lucide-react';
import { pinProblem } from '@/lib/auth/pin-rules';
import { SubmitButton } from './submit-button';
import s from './sd-signup.module.css';

export type CityOption = { code: string; name: string; province: string };

const MAX_RESULTS = 12;
const cx = (...n: (string | false | null | undefined)[]) => n.filter(Boolean).join(' ');

// SD sign-up form, filled in together with a parent. Field names match registerSd:
// grade, city (region code), pin, pin2, pendamping. The server checks everything again.
export function SdSignupForm({ action, cities, guardian }: { action: (formData: FormData) => void; cities: CityOption[]; guardian: string }) {
  const [grade, setGrade] = useState('');
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [show, setShow] = useState(false);
  const [city, setCity] = useState<CityOption | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const cityInput = useRef<HTMLInputElement>(null);

  const weak = pin.length === 6 ? pinProblem(pin) : null;
  const pinOk = pin.length === 6 && !weak;
  const mismatch = pin.length === 6 && pin2.length === 6 && pin !== pin2;
  const matched = pinOk && pin2.length === 6 && pin === pin2;

  function check(event: React.FormEvent<HTMLFormElement>) {
    const problem = !grade ? 'Pilih kelas anak dulu.'
      : !city ? 'Ketik lalu pilih kota atau kabupaten dari daftar yang muncul.'
      : pin.length < 6 ? 'Lengkapi 6 angka PIN.'
      : weak ? 'PIN terlalu mudah ditebak. Hindari angka yang sama atau berurutan.'
      : pin !== pin2 ? 'PIN ulangan belum sama. Cek lagi angkanya.'
      : !consent ? 'Centang persetujuan orang tua atau wali untuk melanjutkan.'
      : '';
    if (problem) {
      event.preventDefault();
      setError(problem);
      if (!city) cityInput.current?.focus();
    }
  }

  return (
    <form action={action} onSubmit={check} className={s.form} noValidate>
      <fieldset className={s.group}>
        <legend className={s.label}>Kelas berapa?</legend>
        <div className={s.grades}>
          {['1', '2', '3', '4', '5', '6'].map((g) => (
            <label key={g} className={s.grade}>
              <input type="radio" name="grade" value={g} aria-label={`Kelas ${g}`} checked={grade === g} onChange={() => { setGrade(g); setError(''); }} />
              <small aria-hidden="true">Kelas</small>
              <strong aria-hidden="true">{g}</strong>
            </label>
          ))}
        </div>
      </fieldset>

      <CityCombobox cities={cities} value={city} inputRef={cityInput} onChange={(c) => { setCity(c); setError(''); }} />

      <div className={s.group}>
        <div className={s.labelRow}>
          <label htmlFor="pin" className={s.label}>PIN 6 angka</label>
          <button type="button" className={s.eye} onClick={() => setShow(!show)} aria-pressed={show}>
            {show ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />} {show ? 'Sembunyikan' : 'Lihat'}
          </button>
        </div>
        <PinBoxes id="pin" name="pin" value={pin} show={show} state={weak ? 'error' : pinOk ? 'ok' : undefined} describedBy="pin-hint"
          onChange={(v) => { setPin(v); setError(''); if (v.length === 6 && !pinProblem(v)) document.getElementById('pin2')?.focus(); }} />
        <p id="pin-hint" className={cx(s.hint, weak && s.hintBad)} aria-live="polite">{weak ? 'PIN terlalu mudah. Ganti angka lain, ya.' : 'Bukan 111111 atau 123456. PIN ini rahasia, jangan kasih tahu teman.'}</p>
      </div>

      <div className={s.group}>
        <div className={s.labelRow}>
          <label htmlFor="pin2" className={s.label}>Ulangi PIN</label>
          {matched && <span className={s.okTag}><CircleCheck size={14} aria-hidden="true" /> Sama</span>}
        </div>
        <PinBoxes id="pin2" name="pin2" value={pin2} show={show} state={mismatch ? 'error' : matched ? 'ok' : undefined} describedBy="pin2-hint"
          onChange={(v) => { setPin2(v); setError(''); }} />
        <p id="pin2-hint" className={cx(s.hint, s.hintBad)} aria-live="polite">{mismatch ? 'PIN belum sama.' : ''}</p>
      </div>

      <label className={s.consent}>
        <input type="checkbox" name="pendamping" value="ya" checked={consent} onChange={(e) => { setConsent(e.target.checked); setError(''); }} />
        <span>Saya orang tua atau wali anak ini, dan saya setuju anak memakai SAVORA (prototipe dengan data fiktif).</span>
      </label>

      {error && <p className={s.error} role="alert"><CircleAlert size={16} aria-hidden="true" /> {error}</p>}

      <SubmitButton pending="Menyiapkan akun…">Buat akun</SubmitButton>
      <p className={s.footnote}>Masuk sebagai orang tua: <strong>{guardian}</strong>. Jangan tulis nama asli, alamat, atau cerita nyata.</p>
    </form>
  );
}

function PinBoxes({ id, name, value, show, state, describedBy, onChange }: {
  id: string; name: string; value: string; show: boolean; state?: 'ok' | 'error'; describedBy: string; onChange: (v: string) => void;
}) {
  return (
    <div className={cx(s.pin, state === 'ok' && s.pinOk, state === 'error' && s.pinBad)}>
      <input id={id} name={name} type={show ? 'text' : 'password'} inputMode="numeric" autoComplete="new-password"
        maxLength={6} pattern="[0-9]{6}" value={value} aria-describedby={describedBy} aria-invalid={state === 'error'}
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
