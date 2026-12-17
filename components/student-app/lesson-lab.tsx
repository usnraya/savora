'use client';

// Interactive illustrations for SMP lessons. Every control is a real button or checkbox with a visible
// focus ring; changes are announced through aria-live text; motion is off under reduced motion.
import { useState } from 'react';
import {
  ArrowRight, Check, CheckCheck, CircleCheck, CircleX, Info, Lightbulb, Lock, MapPin, MessageSquareWarning,
  MessagesSquare, Newspaper, RotateCcw, Camera, Sparkles, TriangleAlert, ArrowDownCircle,
} from 'lucide-react';
import type { LabName } from '@/lib/learning/lesson-steps';
import s from './lesson-lab.module.css';

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

function Pills<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; text: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className={s.pills} role="group" aria-label={label}>
      <span className={s.pillsLabel} aria-hidden="true">{label}:</span>
      {items.map((item) => (
        <button key={item.id} type="button" aria-pressed={value === item.id} className={cx(s.pill, value === item.id && s.pillOn)} onClick={() => onChange(item.id)}>{item.text}</button>
      ))}
    </div>
  );
}

/* ---------- Bahasa Indonesia: kalimat efektif ---------- */
type Part = { t: string; x?: boolean };
const sentences: { id: 'kelas' | 'tugas'; label: string; parts: Part[]; clean: string; note: string }[] = [
  {
    id: 'kelas', label: 'Pengumuman kelas',
    parts: [{ t: 'Para', x: true }, { t: ' siswa' }, { t: '-siswa', x: true }, { t: ' diharapkan ' }, { t: 'agar supaya ', x: true }, { t: 'segera masuk ke ' }, { t: 'dalam ', x: true }, { t: 'kelas.' }],
    clean: 'Siswa diharapkan segera masuk ke kelas.',
    note: '"Para" dan pengulangan "-siswa" sama-sama bermakna jamak. "Agar supaya" tidak perlu karena sudah ada "diharapkan", dan "ke dalam kelas" cukup "ke kelas".',
  },
  {
    id: 'tugas', label: 'Tugas kelompok',
    parts: [{ t: 'Tugas kelompok itu sangat sulit ' }, { t: 'sekali ', x: true }, { t: 'sehingga kita harus ' }, { t: 'bekerja sama ', x: true }, { t: 'saling ' }, { t: 'bantu-', x: true }, { t: 'membantu.' }],
    clean: 'Tugas kelompok itu sangat sulit sehingga kita harus saling membantu.',
    note: '"Sangat ... sekali" bermakna sama, jadi pilih satu. "Bekerja sama saling bantu-membantu" cukup ditulis "saling membantu".',
  },
];

export function SentenceCleaner() {
  const [id, setId] = useState<'kelas' | 'tugas'>('kelas');
  const [clean, setClean] = useState(false);
  const ex = sentences.find((e) => e.id === id)!;
  return (
    <div className={s.lab}>
      <div className={s.toolbar}>
        <Pills label="Contoh" items={sentences.map((e) => ({ id: e.id, text: e.label }))} value={id} onChange={(v) => { setId(v); setClean(false); }} />
        <button type="button" className={s.action} aria-pressed={clean} onClick={() => setClean(!clean)}>
          {clean ? <RotateCcw size={16} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />} {clean ? 'Tampilkan awal' : 'Rapikan kalimat'}
        </button>
      </div>
      <div className={s.stage}>
        <svg viewBox="0 0 160 150" className={s.phone} aria-hidden="true">
          <circle cx="80" cy="75" r="62" fill="var(--accent-soft)" />
          <rect x="44" y="20" width="72" height="114" rx="14" fill="#1e293b" />
          <rect x="50" y="30" width="60" height="88" rx="8" fill="#f8fafc" />
          <rect x="68" y="23" width="24" height="4" rx="2" fill="#475569" />
          <rect x="56" y="42" width="38" height="14" rx="6" fill="#ffe4e6" />
          <line x1="61" y1="49" x2="88" y2="49" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" />
          <rect x="66" y="64" width="38" height="16" rx="6" fill="#dbeafe" />
          <line x1="72" y1="72" x2="98" y2="72" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="114" cy="108" r="14" fill="#10b981" stroke="#fff" strokeWidth="3" />
          <path d="M108 108l4 4 8-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className={s.bubbles}>
          <div className={s.bubbleRow}>
            <span className={cx(s.avatar, s.avatarBad)} aria-hidden="true"><MessageSquareWarning size={16} /></span>
            <div className={s.bubble}>
              <div className={s.bubbleHead}>
                <span className={s.badKicker}>Sebelum (tidak efektif)</span>
                <span className={cx(s.tag, clean ? s.tagOk : s.tagBad)} aria-live="polite">{clean ? 'Kata boros dicoret' : 'Banyak kata boros'}</span>
              </div>
              <p className={s.sentence}>
                {ex.parts.map((p, i) => p.x
                  ? (clean ? <del key={i} className={cx(s.waste, s.wasteOn)}>{p.t}</del> : <span key={i} className={s.waste}>{p.t}</span>)
                  : <span key={i}>{p.t}</span>)}
              </p>
            </div>
          </div>
          <div className={cx(s.bubbleRow, !clean && s.dim)}>
            <span className={cx(s.avatar, s.avatarGood)} aria-hidden="true"><CheckCheck size={16} /></span>
            <div className={cx(s.bubble, s.bubbleGood)}>
              <div className={s.bubbleHead}>
                <span className={s.goodKicker}>Sesudah (kalimat efektif)</span>
                <span className={cx(s.tag, s.tagAccent)}>Hemat dan jelas</span>
              </div>
              <p className={s.cleanText}>{ex.clean}</p>
              <p className={s.note}>{ex.note}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Bahasa Indonesia: unsur berita ---------- */
const newsParts = {
  apa: { label: 'Apa', en: 'What', tone: s.nBlue, text: 'Peristiwa utama yang diberitakan: lomba kebersihan antarkelas.' },
  dimana: { label: 'Di mana', en: 'Where', tone: s.nGreen, text: 'Tempat terjadinya peristiwa: di lingkungan SMP Harapan.' },
  kapan: { label: 'Kapan', en: 'When', tone: s.nAmber, text: 'Waktu kegiatan: Senin, 14 Desember 2026.' },
  siapa: { label: 'Siapa', en: 'Who', tone: s.nViolet, text: 'Pihak yang diberitakan: Kelas 8B, yang menjadi juara.' },
  mengapa: { label: 'Mengapa', en: 'Why', tone: s.nRose, text: 'Alasan kegiatan diadakan: menumbuhkan kesadaran menjaga kesehatan dan kenyamanan ruang belajar.' },
  bagaimana: { label: 'Bagaimana', en: 'How', tone: s.nCyan, text: 'Cara penilaian: memeriksa kerapian meja, kebersihan lantai, dan pemilahan sampah setiap pagi.' },
} as const;
type NewsKey = keyof typeof newsParts;

export function NewsFinder() {
  const [part, setPart] = useState<NewsKey>('apa');
  const mark = (key: NewsKey, text: string) => key === part ? <mark className={cx(s.newsMark, newsParts[key].tone)}>{text}</mark> : <span>{text}</span>;
  return (
    <div className={s.lab}>
      <div className={s.pillsWrap} role="group" aria-label="Pilih unsur berita">
        {(Object.keys(newsParts) as NewsKey[]).map((key) => (
          <button key={key} type="button" aria-pressed={part === key} className={cx(s.pill, part === key && cx(s.pillTone, newsParts[key].tone))} onClick={() => setPart(key)}>
            {newsParts[key].label} <span lang="en">({newsParts[key].en})</span>
          </button>
        ))}
      </div>
      <div className={s.paper}>
        <div className={s.paperHead}><span><Newspaper size={16} aria-hidden="true" /> Warta Sekolah</span><small>Contoh berita fiktif</small></div>
        <div className={s.paperBody}>
          <svg viewBox="0 0 220 140" className={s.trophy} aria-hidden="true">
            <rect x="6" y="6" width="208" height="128" rx="12" fill="#ecfdf5" />
            <circle cx="44" cy="36" r="4" fill="#fbbf24" /><circle cx="176" cy="32" r="5" fill="#fbbf24" /><circle cx="182" cy="64" r="3" fill="#34d399" />
            <path d="M88 40h44l-6 38c-2 10-30 10-32 0z" fill="#f59e0b" stroke="#d97706" strokeWidth="2" />
            <path d="M88 48c-16 0-16 20 3 22M132 48c16 0 16 20-3 22" fill="none" stroke="#f59e0b" strokeWidth="5" strokeLinecap="round" />
            <rect x="104" y="84" width="12" height="14" fill="#d97706" /><rect x="86" y="98" width="48" height="12" rx="4" fill="#78350f" />
            <rect x="60" y="114" width="100" height="18" rx="9" fill="#10b981" />
            <text x="110" y="126.5" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">JUARA 1 · 8B</text>
          </svg>
          <div>
            <h4 className={s.headline}>Kelas 8B Juara Lomba Kebersihan Antarkelas</h4>
            <p className={s.newsText}>
              {mark('siapa', 'Kelas 8B')} berhasil meraih juara pertama dalam {mark('apa', 'lomba kebersihan antarkelas')} yang digelar {mark('dimana', 'di lingkungan SMP Harapan')} pada {mark('kapan', 'Senin, 14 Desember 2026')}. Kegiatan ini diadakan {mark('mengapa', 'untuk menumbuhkan kesadaran menjaga kesehatan dan kenyamanan ruang belajar')}. Penilaian dilakukan {mark('bagaimana', 'dengan memeriksa kerapian meja, kebersihan lantai, serta pemilahan sampah organik dan anorganik')} setiap pagi oleh tim juri guru.
            </p>
          </div>
        </div>
        <p className={s.paperNote} aria-live="polite"><Info size={16} aria-hidden="true" /><span><strong>{newsParts[part].label} ({newsParts[part].en}):</strong> {newsParts[part].text}</span></p>
      </div>
    </div>
  );
}

/* ---------- Bahasa Inggris: tenses ---------- */
const tenses = {
  past: { x: 60, tab: 'Yesterday', name: 'Simple Past Tense', scene: 'Kemarin', sub: 'Sudah selesai', verb: 'studied', rest: 'English yesterday.', meaning: 'Rani belajar bahasa Inggris kemarin (kejadian sudah selesai).', formula: 'S + Verb-2' },
  present: { x: 180, tab: 'Every day', name: 'Simple Present Tense', scene: 'Setiap hari', sub: 'Kebiasaan rutin', verb: 'studies', rest: 'English every day.', meaning: 'Rani belajar bahasa Inggris setiap hari (kebiasaan rutin).', formula: 'S + Verb-1 (s/es)' },
  future: { x: 300, tab: 'Tomorrow', name: 'Simple Future Tense', scene: 'Besok', sub: 'Rencana', verb: 'will study', rest: 'English tomorrow.', meaning: 'Rani akan belajar bahasa Inggris besok (rencana masa depan).', formula: 'S + will + Verb-1' },
} as const;
type TenseKey = keyof typeof tenses;

export function TenseTimeline() {
  const [tense, setTense] = useState<TenseKey>('present');
  const t = tenses[tense];
  const keys = Object.keys(tenses) as TenseKey[];
  return (
    <div className={s.lab}>
      <div className={s.toolbar}>
        <Pills label="Pilih waktu" items={keys.map((k) => ({ id: k, text: `${tenses[k].tab} (${k[0].toUpperCase()}${k.slice(1)})` }))} value={tense} onChange={setTense} />
      </div>
      <div className={s.panel}>
        <svg viewBox="0 0 360 180" className={s.timeline} role="img" aria-label={`Garis waktu. Yang dipilih: ${t.scene}, ${t.name}.`}>
          {keys.map((k) => {
            const on = k === tense; const v = tenses[k];
            return (
              <g key={k}>
                <rect x={v.x - 54} y="10" width="108" height="62" rx="14" fill={on ? 'var(--accent-soft)' : '#f1f5f9'} stroke={on ? 'var(--accent)' : '#e2e8f0'} strokeWidth={on ? 2 : 1.5} />
                <text x={v.x} y="36" textAnchor="middle" fontSize="12" fontWeight="800" fill={on ? 'var(--accent)' : '#64748b'}>{v.scene}</text>
                <text x={v.x} y="56" textAnchor="middle" fontSize="10" fontWeight="600" fill={on ? 'var(--accent-ink)' : '#64748b'}>{v.sub}</text>
                <text x={v.x} y="160" textAnchor="middle" fontSize="11" fontWeight="700" fill={on ? 'var(--accent)' : '#475569'}>{v.name.replace(' Tense', '')}</text>
              </g>
            );
          })}
          <line x1="30" y1="122" x2="336" y2="122" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          <path d="M328 116l9 6-9 6" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          {keys.map((k) => { const on = k === tense; const v = tenses[k]; return <circle key={`d${k}`} cx={v.x} cy="122" r={on ? 11 : 8} fill={on ? 'var(--accent)' : '#94a3b8'} stroke={on ? 'var(--accent-soft)' : '#fff'} strokeWidth={on ? 4 : 3} />; })}
          <g className={s.marker} style={{ transform: `translate(${t.x}px, 122px)` }}>
            <rect x="-24" y="-38" width="48" height="20" rx="10" fill="var(--accent)" />
            <text x="0" y="-24" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">RANI</text>
            <path d="M-5 -18h10l-5 6z" fill="var(--accent)" />
          </g>
        </svg>
        <div className={s.sentenceBox} aria-live="polite">
          <div>
            <span className={cx(s.tag, s.tagAccent)}>{t.name}</span>
            <p className={s.bigSentence} lang="en">Rani <span key={tense} className={s.verb}>{t.verb}</span> {t.rest}</p>
            <p className={s.note}>Artinya: {t.meaning}</p>
          </div>
          <div className={s.formulaMini}><small>Pola singkat</small><strong>{t.formula}</strong></div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Bahasa Inggris: subject-verb agreement ---------- */
const subjects = [
  { name: 'I', third: false, label: 'saya' }, { name: 'You', third: false, label: 'kamu' }, { name: 'We', third: false, label: 'kami/kita' },
  { name: 'They', third: false, label: 'mereka' }, { name: 'He', third: true, label: 'dia laki-laki, satu orang' }, { name: 'She', third: true, label: 'dia perempuan, satu orang' },
  { name: 'Rani & Budi', third: false, label: 'dua orang, jamak' },
] as const;

export function SubjectSwitcher() {
  const [name, setName] = useState<string>('She');
  const sub = subjects.find((x) => x.name === name) ?? subjects[5];
  return (
    <div className={s.lab}>
      <Pills label="Pilih subjek" items={subjects.map((x) => ({ id: x.name, text: x.name }))} value={name} onChange={setName} />
      <div className={s.panel}>
        <div className={s.blocks} lang="en">
          <div className={s.block}><small>Subjek</small><strong key={name} className={s.pop}>{sub.name}</strong></div>
          <div className={cx(s.block, sub.third ? s.blockGreen : s.blockAccent)}>
            <small>{sub.third ? 'Kata kerja (+s)' : 'Kata kerja (bentuk dasar)'}</small>
            <strong>walk{sub.third && <span key={name} className={cx(s.suffix, s.pop)}>s</span>}</strong>
          </div>
          <div className={cx(s.block, s.blockPlain)}><small>Keterangan</small><span>to school every morning.</span></div>
        </div>
        <p className={cx(s.rule, sub.third ? s.ruleGreen : s.ruleAccent)} aria-live="polite">
          <span aria-hidden="true">{sub.third ? <CircleCheck size={18} /> : <Info size={18} />}</span>
          <span>{sub.third
            ? <><strong>Tambah -s untuk orang ketiga tunggal.</strong> Subjeknya <strong>{sub.name}</strong> ({sub.label}), jadi <em>walk</em> menjadi <strong>walks</strong>.</>
            : <><strong>Tanpa akhiran -s.</strong> Subjeknya <strong>{sub.name}</strong> ({sub.label}), jadi pakai bentuk dasar <strong>walk</strong>.</>}</span>
        </p>
      </div>
    </div>
  );
}

/* ---------- IPA: lampu dan kipas ---------- */
type Device = 'all' | 'lamp' | 'fan';
export function EnergyDevices() {
  const [show, setShow] = useState<Device>('all');
  return (
    <div className={s.lab}>
      <Pills label="Lihat aliran energi" items={[{ id: 'all' as Device, text: 'Keduanya' }, { id: 'lamp' as Device, text: 'Lampu' }, { id: 'fan' as Device, text: 'Kipas angin' }]} value={show} onChange={setShow} />
      <div className={s.duo}>
        <figure className={cx(s.device, show === 'fan' && s.faded)}>
          <figcaption>A. Lampu</figcaption>
          <svg viewBox="0 0 200 150" className={s.deviceArt} aria-hidden="true">
            <path d="M14 118h40v-24h32" fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M14 118h40v-24h32" fill="none" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" className={s.flow} />
            <circle cx="120" cy="80" r="38" fill="#fef08a" className={s.glow} />
            <path d="M120 46c-18 0-30 14-30 30 0 12 8 20 14 28v8h32v-8c6-8 14-16 14-28 0-16-12-30-30-30z" fill="#fef9c3" stroke="#eab308" strokeWidth="2.5" />
            <path d="M110 104l4-22 6 6 6-6 4 22" fill="none" stroke="#ca8a04" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="104" y="112" width="32" height="16" rx="4" fill="#64748b" />
            <path d="M120 32v-9M156 54l8-6M162 78h9M84 54l-8-6" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <p className={s.chain}><span className={s.chip}>Listrik</span><ArrowRight size={14} aria-hidden="true" /><span className={cx(s.chip, s.chipWarm)}>Cahaya + panas</span></p>
        </figure>
        <figure className={cx(s.device, show === 'lamp' && s.faded)}>
          <figcaption>B. Kipas angin</figcaption>
          <svg viewBox="0 0 200 150" className={s.deviceArt} aria-hidden="true">
            <path d="M10 138h56" fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M10 138h56" fill="none" stroke="#93c5fd" strokeWidth="2" strokeLinecap="round" className={s.flow} />
            <path d="M52 146h46l-8-12H60z" fill="#334155" /><rect x="70" y="96" width="12" height="40" rx="4" fill="#475569" />
            <circle cx="76" cy="62" r="44" fill="#eff6ff" stroke="#3b82f6" strokeWidth="3" />
            <g className={show === 'lamp' ? undefined : s.spin} style={{ transformOrigin: '76px 62px' }}>
              <ellipse cx="76" cy="36" rx="10" ry="21" fill="#2563eb" />
              <ellipse cx="76" cy="36" rx="10" ry="21" fill="#3b82f6" transform="rotate(120 76 62)" />
              <ellipse cx="76" cy="36" rx="10" ry="21" fill="#60a5fa" transform="rotate(240 76 62)" />
            </g>
            <circle cx="76" cy="62" r="8" fill="#1e293b" /><circle cx="76" cy="62" r="3.5" fill="#93c5fd" />
            <path d="M128 44q24-6 48 0M132 62h52M128 80q24 6 48 0" fill="none" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" className={s.flow} />
          </svg>
          <p className={s.chain}><span className={s.chip}>Listrik</span><ArrowRight size={14} aria-hidden="true" /><span className={cx(s.chip, s.chipCool)}>Gerak</span></p>
        </figure>
      </div>
      <p className={s.rule + ' ' + s.ruleAccent}><span aria-hidden="true"><Info size={18} /></span><span>Bentuk energinya berubah, tetapi <strong>jumlah totalnya tetap sama</strong>.</span></p>
    </div>
  );
}

/* ---------- IPA: buku jatuh ---------- */
export function FallingBook() {
  const [dropped, setDropped] = useState(false);
  const [ep, ek] = dropped ? [10, 90] : [100, 0];
  return (
    <div className={cx(s.lab, s.split)}>
      <div className={s.panel}>
        <svg viewBox="0 0 300 210" className={s.bookArt} role="img" aria-label={dropped ? 'Buku sudah jatuh hampir menyentuh lantai.' : 'Buku diam di atas rak tinggi.'}>
          <line x1="10" y1="196" x2="290" y2="196" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          <rect x="20" y="66" width="120" height="10" rx="4" fill="#92400e" /><rect x="30" y="76" width="8" height="120" fill="#a16207" /><rect x="122" y="76" width="8" height="120" fill="#a16207" />
          <rect x="34" y="36" width="70" height="30" rx="4" fill="var(--accent)" /><rect x="34" y="36" width="11" height="30" rx="2" fill="var(--accent-ink)" />
          <line x1="190" y1="70" x2="190" y2="190" stroke="#fde68a" strokeWidth="4" strokeDasharray="6 6" />
          <g className={s.book} style={{ transform: `translateY(${dropped ? 124 : 0}px)` }}>
            <rect x="150" y="36" width="80" height="30" rx="4" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
            <rect x="150" y="36" width="12" height="30" rx="2" fill="#b45309" />
            <line x1="170" y1="46" x2="218" y2="46" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          <line x1="270" y1="36" x2="270" y2="196" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M264 42l6-8 6 8M264 190l6 8 6-8" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
          <text x="282" y="120" fontSize="11" fontWeight="700" fill="#64748b" transform="rotate(90 282 120)" textAnchor="middle">tinggi</text>
        </svg>
      </div>
      <div className={s.meters}>
        <div className={s.meter}><p><span>Energi potensial</span><b>{ep}%</b></p><span className={s.track}><span className={s.fillEp} style={{ width: `${ep}%` }} /></span></div>
        <div className={s.meter}><p><span>Energi kinetik</span><b>{ek}%</b></p><span className={s.track}><span className={s.fillEk} style={{ width: `${ek}%` }} /></span></div>
        <p className={s.caption} aria-live="polite">{dropped
          ? <>Saat buku jatuh, <strong>energi potensial</strong> berkurang dan berubah menjadi <strong>energi kinetik</strong> (gerak).</>
          : <>Buku diam di rak tinggi. Energinya tersimpan sebagai <strong>energi potensial</strong>.</>}</p>
        <button type="button" className={cx(s.bigButton, dropped && s.bigButtonDark)} onClick={() => setDropped(!dropped)}>
          {dropped ? <RotateCcw size={16} aria-hidden="true" /> : <ArrowDownCircle size={16} aria-hidden="true" />} {dropped ? 'Kembalikan ke rak' : 'Jatuhkan buku'}
        </button>
      </div>
    </div>
  );
}

/* ---------- Keamanan digital ---------- */
const footprints = {
  upload: { icon: Camera, title: 'Unggahan', text: 'Foto, video, dan status yang kamu bagikan.', tip: 'Cek latar foto: nama sekolah, nomor rumah, atau seragam bisa menunjukkan di mana kamu berada.' },
  interact: { icon: MessagesSquare, title: 'Interaksi', text: 'Komentar, tanda suka, dan pesan di grup.', tip: 'Komentar bisa disalin dan dibaca orang lain bertahun-tahun kemudian. Tulis seperti sedang bicara langsung.' },
  location: { icon: MapPin, title: 'Lokasi', text: 'Tempat yang kamu tandai atau terlihat di foto.', tip: 'Matikan penanda lokasi otomatis dan hindari membagikan lokasi saat ini di akun publik.' },
} as const;
type FootKey = keyof typeof footprints;

export function FootprintMap() {
  const [key, setKey] = useState<FootKey>('upload');
  const keys = Object.keys(footprints) as FootKey[];
  const ys = { upload: 30, interact: 80, location: 130 };
  return (
    <div className={s.lab}>
      <div className={cx(s.panel, s.footStage)}>
        <svg viewBox="0 0 240 160" className={s.footArt} aria-hidden="true">
          {keys.map((k) => <path key={k} d={`M92 80 Q150 ${ys[k]} 214 ${ys[k]}`} fill="none" stroke={k === key ? 'var(--accent)' : '#cbd5e1'} strokeWidth={k === key ? 3 : 2} strokeDasharray="6 5" className={k === key ? s.flow : undefined} />)}
          {keys.map((k) => <circle key={`c${k}`} cx="218" cy={ys[k]} r={k === key ? 9 : 6} fill={k === key ? 'var(--accent)' : '#cbd5e1'} />)}
          <rect x="30" y="20" width="64" height="120" rx="14" fill="#1e293b" />
          <rect x="36" y="32" width="52" height="96" rx="9" fill="var(--accent-soft)" />
          <ellipse cx="54" cy="70" rx="7" ry="10" fill="var(--accent)" opacity=".55" /><ellipse cx="70" cy="92" rx="7" ry="10" fill="var(--accent)" opacity=".8" />
          <text x="62" y="120" textAnchor="middle" fontSize="9" fontWeight="800" fill="var(--accent)">HP KAMU</text>
        </svg>
        <div className={s.choiceList} role="group" aria-label="Jenis jejak digital">
          {keys.map((k) => {
            const F = footprints[k]; const Icon = F.icon;
            return (
              <button key={k} type="button" aria-pressed={k === key} className={cx(s.choice, k === key && s.choiceOn)} onClick={() => setKey(k)}>
                <span className={s.choiceIcon} aria-hidden="true"><Icon size={18} /></span>
                <span><strong>{F.title}</strong><small>{F.text}</small></span>
              </button>
            );
          })}
        </div>
      </div>
      <p className={cx(s.rule, s.ruleAccent)} aria-live="polite"><span aria-hidden="true"><Lightbulb size={18} /></span><span><strong>Tips {footprints[key].title.toLowerCase()}:</strong> {footprints[key].tip}</span></p>
    </div>
  );
}

const flags = {
  caps: { label: 'Huruf kapital', text: 'Huruf kapital dan tanda seru berlebihan dipakai untuk membuat panik.' },
  nosource: { label: 'Tanpa sumber', text: 'Tidak ada sumber resmi atau tanggal. Siapa yang mengumumkan?' },
  urge: { label: 'Desakan menyebar', text: 'Desakan "sebarkan sekarang" membuat orang membagikan tanpa memeriksa.' },
} as const;
type FlagKey = keyof typeof flags;
const hoaxChecks = [
  { title: 'Siapa sumbernya?', text: 'Apakah dari akun resmi sekolah atau media tepercaya?' },
  { title: 'Kapan terjadinya?', text: 'Kabar lama sering disebar ulang seolah baru.' },
  { title: 'Ada yang memberitakan sama?', text: 'Bandingkan dengan beberapa sumber tepercaya.' },
  { title: 'Tahan dulu', text: 'Kalau ragu, jangan dibagikan ke grup atau teman.' },
];

function Checklist({ items, label, tone = 'accent', onCount }: { items: { title: string; text: string }[]; label: string; tone?: 'accent' | 'green'; onCount?: (n: number) => void }) {
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const toggle = (i: number) => {
    const next = done.map((v, j) => (j === i ? !v : v));
    setDone(next);
    onCount?.(next.filter(Boolean).length);
  };
  return (
    <ul className={s.checks} aria-label={label}>
      {items.map((item, i) => (
        <li key={item.title}>
          <label className={cx(s.check, done[i] && (tone === 'green' ? s.checkGreen : s.checkOn))}>
            <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
            <span className={s.box} aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
            <span><strong>{item.title}</strong><small>{item.text}</small></span>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function HoaxChecker() {
  const [on, setOn] = useState<FlagKey[]>([]);
  const [count, setCount] = useState(0);
  const flip = (k: FlagKey) => setOn(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]);
  const last = on[on.length - 1];
  const part = (k: FlagKey, text: string) => on.includes(k) ? <mark className={s.flagMark}>{text}</mark> : <span>{text}</span>;
  return (
    <div className={s.lab}>
      <div className={s.panel}>
        <div className={s.panelHead}>
          <span className={s.kicker}>Contoh pesan berantai (fiktif)</span>
          <div className={s.pillsWrap} role="group" aria-label="Sorot tanda hoaks">
            {(Object.keys(flags) as FlagKey[]).map((k) => (
              <button key={k} type="button" aria-pressed={on.includes(k)} className={cx(s.pill, s.pillSmall, on.includes(k) && s.pillDanger)} onClick={() => flip(k)}>{flags[k].label}</button>
            ))}
          </div>
        </div>
        <div className={s.chainMsg}>
          <span className={s.warnTag}><TriangleAlert size={12} aria-hidden="true" /> Diteruskan berkali-kali</span>
          <p>{part('caps', 'PENTING!!!')} {part('nosource', 'Besok semua sekolah libur.')} {part('urge', 'Sebarkan ke 10 grup sekarang!')}</p>
          <small aria-live="polite">{last ? flags[last].text : 'Ketuk tombol di atas untuk menyorot tanda bahaya hoaks pada pesan ini.'}</small>
        </div>
      </div>
      <div className={s.checkHead}><span className={s.kicker}>Cek dulu sebelum membagikan</span><span className={cx(s.tag, count === 4 ? s.tagOk : s.tagAccent)} aria-live="polite">{count} / 4 dicek</span></div>
      <Checklist items={hoaxChecks} label="Cek dulu sebelum membagikan" onCount={setCount} />
      {count === 4 && <p className={cx(s.rule, s.ruleGreen)}><span aria-hidden="true"><CircleCheck size={18} /></span><span><strong>Mantap!</strong> Kamu sudah memakai empat cara menilai kabar.</span></p>}
    </div>
  );
}

const privacy = {
  bad: [
    { item: 'Alamat rumah', tip: 'Alamat rumah bisa dipakai orang asing untuk menemukanmu.' },
    { item: 'Nomor telepon', tip: 'Nomor HP yang tersebar bisa dipakai untuk spam atau penipuan.' },
    { item: 'Lokasi saat ini', tip: 'Lokasi langsung memberi tahu orang lain di mana kamu berada sekarang.' },
    { item: 'Kata sandi', tip: 'Kata sandi itu rahasia, bahkan teman dekat tidak perlu tahu.' },
  ],
  good: [
    { item: 'Hobi umum', tip: 'Berbagi hobi seperti menggambar atau sepak bola itu aman dan seru.' },
    { item: 'Warna favorit', tip: 'Warna favorit tidak membahayakan data pribadimu.' },
    { item: 'Buku kesukaan', tip: 'Rekomendasi buku adalah hal positif untuk dibagikan.' },
    { item: 'Karya tanpa lokasi', tip: 'Pastikan foto karyamu tidak menampilkan lokasi atau nama sekolah.' },
  ],
};

export function PrivacySorter() {
  const [pick, setPick] = useState<{ side: 'bad' | 'good'; i: number } | null>(null);
  const tip = pick ? privacy[pick.side][pick.i] : null;
  return (
    <div className={s.lab}>
      <div className={s.duo}>
        {(['bad', 'good'] as const).map((side) => (
          <div key={side} className={side === 'bad' ? s.colBad : s.colGood}>
            <p className={s.colHead}>{side === 'bad' ? <CircleX size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />} {side === 'bad' ? 'Jangan dibagikan' : 'Lebih aman'}</p>
            {privacy[side].map((p, i) => (
              <button key={p.item} type="button" aria-pressed={pick?.side === side && pick.i === i} className={cx(s.privacyItem, pick?.side === side && pick.i === i && s.privacyOn)} onClick={() => setPick({ side, i })}>
                <span>{p.item}</span>{side === 'bad' ? <Lock size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className={cx(s.rule, !tip ? s.ruleAccent : pick?.side === 'bad' ? s.ruleRed : s.ruleGreen)} aria-live="polite">
        <span aria-hidden="true">{!tip ? <Info size={18} /> : pick?.side === 'bad' ? <TriangleAlert size={18} /> : <CircleCheck size={18} />}</span>
        <span>{tip ? <><strong>{tip.item}:</strong> {tip.tip}</> : 'Ketuk salah satu informasi untuk melihat alasannya.'}</span>
      </p>
    </div>
  );
}

export function PhotoRequestSteps() {
  return (
    <div className={cx(s.lab, s.split)}>
      <div className={cx(s.panel, s.center)}>
        <svg viewBox="0 0 240 170" className={s.shieldArt} aria-hidden="true">
          <rect x="10" y="42" width="88" height="50" rx="12" fill="#ffe4e6" stroke="#fda4af" strokeWidth="2" />
          <text x="54" y="63" textAnchor="middle" fontSize="10" fontWeight="800" fill="#be123c">“Kirim foto</text>
          <text x="54" y="78" textAnchor="middle" fontSize="10" fontWeight="800" fill="#be123c">sekarang!”</text>
          <g transform="translate(40 0)">
          <path d="M122 26l44 16v46c0 30-21 50-44 60-23-10-44-30-44-60V42z" fill="var(--accent)" stroke="#fff" strokeWidth="4" />
          <path d="M106 86l12 12 22-24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="60" y="140" width="124" height="22" rx="11" fill="var(--accent-soft)" />
          <text x="122" y="155" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="var(--accent)">KAMU BERHAK AMAN</text>
          </g>
        </svg>
      </div>
      <div>
        <span className={s.kicker}>Langkah aman (centang untuk mengingat)</span>
        <Checklist tone="green" label="Langkah aman" items={[
          { title: 'Jangan kirim apa pun', text: 'Kamu berhak menolak permintaan yang membuatmu tidak nyaman.' },
          { title: 'Simpan bukti', text: 'Ambil tangkapan layar percakapan dan nama akunnya.' },
          { title: 'Blokir dan laporkan akunnya', text: 'Pakai fitur blokir dan lapor di aplikasi.' },
          { title: 'Ceritakan ke orang dewasa tepercaya', text: 'Orang tua, wali, atau guru BK.' },
        ]} />
      </div>
    </div>
  );
}

/* ---------- Empati ---------- */
const scenarios = [
  { text: 'Bima dan Rani saling melempar lelucon ringan tentang film favorit mereka. Keduanya tertawa dan langsung berhenti saat bel masuk berbunyi.', answer: 'sehat', exp: 'Kedua pihak sama-sama nyaman, setara, dan tidak ada yang direndahkan.' },
  { text: 'Setiap istirahat, foto Dimas dijadikan stiker ejekan di grup kelas meskipun Dimas sudah berulang kali meminta dihapus.', answer: 'perundungan', exp: 'Ini perundungan di dunia maya: dilakukan berulang dan tetap dilanjutkan walau diminta berhenti.' },
  { text: 'Sekelompok siswa sengaja menyembunyikan tas Sari dan menertawakannya saat ia panik mencari.', answer: 'perundungan', exp: 'Ada yang tersakiti dan posisinya tidak setara, jadi ini bukan bercanda sehat.' },
] as const;

function People({ tone }: { tone: 'bad' | 'good' }) {
  if (tone === 'bad') {
    return (
      <svg viewBox="0 0 280 130" className={s.peopleArt} aria-hidden="true">
        <circle cx="70" cy="52" r="14" fill="#fb7185" /><path d="M52 104c0-24 36-24 36 0" fill="#e11d48" />
        <circle cx="110" cy="54" r="13" fill="#fda4af" /><path d="M94 104c0-22 32-22 32 0" fill="#f43f5e" />
        <rect x="128" y="24" width="56" height="22" rx="11" fill="#fff" stroke="#fda4af" strokeWidth="1.5" />
        <text x="156" y="39" textAnchor="middle" fontSize="10" fontWeight="800" fill="#be123c">“Haha!”</text>
        <circle cx="222" cy="62" r="14" fill="#cbd5e1" /><path d="M204 108c0-22 36-22 36 0" fill="#94a3b8" />
        <circle cx="217" cy="60" r="1.6" fill="#475569" /><circle cx="227" cy="60" r="1.6" fill="#475569" />
        <path d="M217 68q5-4 10 0" fill="none" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 280 130" className={s.peopleArt} aria-hidden="true">
      <rect x="100" y="16" width="80" height="20" rx="10" fill="#fff" stroke="#6ee7b7" strokeWidth="1.5" />
      <text x="140" y="30" textAnchor="middle" fontSize="10" fontWeight="800" fill="#047857">Semua tertawa</text>
      {[80, 140, 200].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="60" r="14" fill={i === 1 ? '#34d399' : '#6ee7b7'} /><path d={`M${x - 18} 106c0-22 36-22 36 0`} fill={i === 1 ? '#059669' : '#10b981'} />
          <path d={`M${x - 5} 64q5 4 10 0`} fill="none" stroke="#065f46" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

export function BullyCompare() {
  const [tab, setTab] = useState<'compare' | 'scenario'>('compare');
  const [answers, setAnswers] = useState<(string | null)[]>(scenarios.map(() => null));
  return (
    <div className={s.lab}>
      <div className={s.segment} role="group" aria-label="Pilih tampilan">
        <button type="button" aria-pressed={tab === 'compare'} onClick={() => setTab('compare')}>Lihat perbandingan</button>
        <button type="button" aria-pressed={tab === 'scenario'} onClick={() => setTab('scenario')}>Uji situasi (3 kasus)</button>
      </div>
      {tab === 'compare' ? (
        <div className={s.duo}>
          <div className={s.colBad}>
            <People tone="bad" />
            <p className={s.colHead}><CircleX size={16} aria-hidden="true" /> Perundungan</p>
            {['Ada yang tersakiti', 'Terjadi berulang', 'Tetap dilakukan walau diminta berhenti', 'Korban sulit membela diri'].map((t) => <p key={t} className={s.colItem}>{t}</p>)}
          </div>
          <div className={s.colGood}>
            <People tone="good" />
            <p className={s.colHead}><CircleCheck size={16} aria-hidden="true" /> Bercanda sehat</p>
            {['Semua ikut tertawa', 'Tidak ada yang direndahkan', 'Langsung berhenti saat diminta', 'Posisi semua setara'].map((t) => <p key={t} className={s.colItem}>{t}</p>)}
          </div>
        </div>
      ) : (
        <ol className={s.cases}>
          {scenarios.map((sc, i) => {
            const picked = answers[i];
            const right = picked === sc.answer;
            return (
              <li key={sc.text}>
                <p>{sc.text}</p>
                <div className={s.caseButtons} role="group" aria-label={`Kasus ${i + 1}`}>
                  {(['sehat', 'perundungan'] as const).map((a) => (
                    <button key={a} type="button" aria-pressed={picked === a} className={cx(s.caseButton, a === 'sehat' ? s.caseGood : s.caseBad, picked === a && s.caseOn)} onClick={() => setAnswers(answers.map((v, j) => (j === i ? a : v)))}>
                      {a === 'sehat' ? 'Bercanda sehat' : 'Perundungan'}
                    </button>
                  ))}
                </div>
                {picked && <p className={cx(s.rule, right ? s.ruleGreen : s.ruleRed)} role="status"><span aria-hidden="true">{right ? <CircleCheck size={18} /> : <CircleX size={18} />}</span><span><strong>{right ? 'Benar!' : 'Belum tepat.'}</strong> {sc.exp}</span></p>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

const empathy = {
  peduli: { label: 'Peduli', quote: '“Aku lihat kamu sedih. Mau cerita?”', note: 'Kalimat ini membuka ruang aman tanpa memaksa temanmu bercerita sebelum ia siap.' },
  menguatkan: { label: 'Menguatkan', quote: '“Itu bukan salahmu.”', note: 'Kalimat sederhana ini membantu menghilangkan rasa bersalah yang sering dirasakan korban perundungan.' },
  menemani: { label: 'Menemani', quote: '“Aku temani ke guru BK, ya?”', note: 'Menawarkan pendampingan membuat temanmu lebih berani dan tidak menghadapi masalah sendirian.' },
} as const;
type EmpKey = keyof typeof empathy;

export function EmpathyPicker() {
  const [key, setKey] = useState<EmpKey>('peduli');
  const e = empathy[key];
  return (
    <div className={s.lab}>
      <Pills label="Pilih sikap" items={(Object.keys(empathy) as EmpKey[]).map((k) => ({ id: k, text: empathy[k].label }))} value={key} onChange={setKey} />
      <div className={cx(s.panel, s.stage)}>
        <svg viewBox="0 0 200 150" className={s.phone} aria-hidden="true">
          <circle cx="100" cy="76" r="64" fill="var(--accent-soft)" />
          <circle cx="72" cy="70" r="17" fill="#60a5fa" /><path d="M46 124c0-28 52-28 52 0" fill="var(--accent)" />
          <circle cx="128" cy="74" r="16" fill="#fda4af" /><path d="M104 124c0-26 48-26 48 0" fill="#f43f5e" />
          <path d="M100 44c0-6-8-8-8-2 0 6 8 12 8 12s8-6 8-12c0-6-8-4-8 2z" fill="#f43f5e" />
          <rect x="44" y="124" width="112" height="16" rx="8" fill="#bfdbfe" />
          <text x="100" y="135.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1e3a8a">SALING MENGUATKAN</text>
        </svg>
        <div className={s.bubbles} aria-live="polite">
          <div className={cx(s.bubble, s.quoteBubble)}>
            <span className={cx(s.tag, s.tagAccent)}>{e.label}</span>
            <p key={key} className={cx(s.quote, s.pop)}>{e.quote}</p>
          </div>
          <p className={s.noteBox}><Lightbulb size={16} aria-hidden="true" /><span>{e.note}</span></p>
        </div>
      </div>
    </div>
  );
}

export function WitnessShield() {
  const [count, setCount] = useState(0);
  return (
    <div className={cx(s.lab, s.split)}>
      <div className={cx(s.panel, s.center)}>
        <svg viewBox="0 0 100 100" className={s.witnessArt} aria-hidden="true">
          <path d="M50 10l34 12v30c0 22-16 36-34 42-18-6-34-20-34-42V22z" fill="var(--accent-soft)" stroke="#93c5fd" strokeWidth="3" />
          <path d="M50 10l34 12v30c0 22-16 36-34 42-18-6-34-20-34-42V22z" fill="var(--accent)" style={{ opacity: 0.15 + count * 0.21 }} className={s.shieldFill} />
          <path d="M38 52l9 9 17-19" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className={s.counter} aria-live="polite">{count} / 4 langkah dicek</p>
        <small className={s.note}>{count === 4 ? 'Perisai saksi aktif. Kamu tahu apa yang harus dilakukan.' : 'Centang semua langkah untuk mengaktifkan perisai saksi.'}</small>
      </div>
      <Checklist tone="green" label="Langkah saksi" onCount={setCount} items={[
        { title: 'Tidak ikut menertawakan atau menyebarkan', text: 'Hentikan dukungan pada perilaku menyakiti.' },
        { title: 'Temani temanmu', text: 'Ajak menjauh dari situasi itu bila aman.' },
        { title: 'Simpan bukti bila terjadi di dunia maya', text: 'Ambil tangkapan layar pesan atau komentar.' },
        { title: 'Lapor ke orang dewasa tepercaya', text: 'Guru, guru BK, atau orang tua.' },
      ]} />
    </div>
  );
}

const labs = {
  sentenceCleaner: SentenceCleaner,
  newsFinder: NewsFinder,
  tenseTimeline: TenseTimeline,
  subjectSwitcher: SubjectSwitcher,
  energyDevices: EnergyDevices,
  fallingBook: FallingBook,
  footprintMap: FootprintMap,
  hoaxChecker: HoaxChecker,
  privacySorter: PrivacySorter,
  photoRequest: PhotoRequestSteps,
  bullyCompare: BullyCompare,
  empathyPicker: EmpathyPicker,
  witnessShield: WitnessShield,
} satisfies Record<LabName, () => React.JSX.Element>;

export function LessonLab({ name }: { name: LabName }) {
  const Lab = labs[name];
  return <Lab />;
}

