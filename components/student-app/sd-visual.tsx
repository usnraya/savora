import type { CSSProperties, ReactNode } from 'react';
import type { SdVisual, SdVisualAt } from '@/lib/learning/sd-visuals';
import styles from './sd-visual.module.css';

const Emoji = ({ children, className }: { children: string; className?: string }) => (
  <span className={className ?? styles.emoji} aria-hidden="true">{children}</span>
);
const repeat = (n: number) => Array.from({ length: n }, (_, i) => i);
const percent = (num: number, den: number) => Math.round((num / den) * 100);

function Equation({ children }: { children: ReactNode }) {
  return <p className={styles.equation}>{children}</p>;
}

function Pie({ num, den }: { num: number; den: number }) {
  const r = 40;
  const wedge = (i: number) => {
    const a0 = (i / den) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / den) * 2 * Math.PI - Math.PI / 2;
    const large = 1 / den > 0.5 ? 1 : 0;
    return `M50 50 L${50 + r * Math.cos(a0)} ${50 + r * Math.sin(a0)} A${r} ${r} 0 ${large} 1 ${50 + r * Math.cos(a1)} ${50 + r * Math.sin(a1)} Z`;
  };
  return (
    <svg viewBox="0 0 100 100" className={styles.pie} aria-hidden="true">
      {repeat(den).map((i) => <path key={i} d={wedge(i)} className={i < num ? styles.pieOn : styles.pieOff} />)}
    </svg>
  );
}

function Place({ n }: { n: number }) {
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return (
    <div className={styles.place}>
      <div className={styles.placeBlocks} aria-hidden="true">
        <span className={styles.rods}>{repeat(tens).map((i) => <span key={i} className={styles.rod}>{repeat(10).map((j) => <i key={j} />)}</span>)}</span>
        <span className={styles.ones}>{repeat(ones).map((i) => <i key={i} />)}</span>
      </div>
      <p className={styles.placeLabel}><strong>{n}</strong><span>{tens} puluhan + {ones} satuan</span></p>
    </div>
  );
}

// An isometric box drawn to the given proportions (scaled to fit), with labelled edges.
function Box({ p, l, t }: { p: number; l: number; t: number }) {
  // Width p runs left to right, depth l goes back at an angle (drawn at half length), height t goes up.
  const k = Math.min(150 / (p + l * 0.5), 90 / (t + l * 0.35));
  const w = p * k, d = l * k * 0.5, h = t * k, rise = l * k * 0.35;
  const x0 = 46, y0 = 8;
  const front = `${x0},${y0 + rise} ${x0 + w},${y0 + rise} ${x0 + w},${y0 + rise + h} ${x0},${y0 + rise + h}`;
  const top = `${x0},${y0 + rise} ${x0 + d},${y0} ${x0 + d + w},${y0} ${x0 + w},${y0 + rise}`;
  const side = `${x0 + w},${y0 + rise} ${x0 + w + d},${y0} ${x0 + w + d},${y0 + h} ${x0 + w},${y0 + rise + h}`;
  const W = x0 + w + d + 44, H = y0 + rise + h + 24;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.box} aria-hidden="true">
      <polygon points={top} className={styles.boxTop} />
      <polygon points={side} className={styles.boxSide} />
      <polygon points={front} className={styles.boxFront} />
      <text x={x0 + w / 2} y={y0 + rise + h + 17} textAnchor="middle">{p} cm</text>
      <text x={x0 + w + d + 5} y={y0 + h / 2 + 4}>{t} cm</text>
      <text x={x0 + d / 2 - 6} y={y0 + rise / 2 + 4} textAnchor="end" className={styles.boxDepth}>{l} cm</text>
    </svg>
  );
}

const planets = [
  { name: 'Merkurius', size: 10, color: '#a8a29e' },
  { name: 'Venus', size: 15, color: '#f4c27a' },
  { name: 'Bumi', size: 16, color: '#3b82f6' },
  { name: 'Mars', size: 12, color: '#e0683f' },
  { name: 'Jupiter', size: 34, color: '#d9a46c' },
  { name: 'Saturnus', size: 28, color: '#e8c98f', ring: true },
  { name: 'Uranus', size: 21, color: '#7dd3e0' },
  { name: 'Neptunus', size: 20, color: '#4f6ee8' },
];

function Body({ visual }: { visual: SdVisual }) {
  switch (visual.kind) {
    case 'add':
      return (
        <>
          <div className={styles.mathRow}>
            <span className={`${styles.pile} ${styles.t_mint}`}>{repeat(visual.a).map((i) => <Emoji key={i}>{visual.emoji}</Emoji>)}</span>
            <span className={styles.op} aria-hidden="true">+</span>
            <span className={`${styles.pile} ${styles.t_sky}`}>{repeat(visual.b).map((i) => <Emoji key={i}>{visual.emoji}</Emoji>)}</span>
          </div>
          <Equation>{visual.a} + {visual.b} = <b>{visual.a + visual.b}</b> {visual.unit}</Equation>
        </>
      );
    case 'sub':
      return (
        <>
          <div className={styles.mathRow}>
            <span className={`${styles.pile} ${styles.t_sun}`}>
              {repeat(visual.total).map((i) => <Emoji key={i} className={i >= visual.total - visual.take ? `${styles.emoji} ${styles.gone}` : styles.emoji}>{visual.emoji}</Emoji>)}
            </span>
          </div>
          <Equation>{visual.total} − {visual.take} = <b>{visual.total - visual.take}</b> {visual.unit}</Equation>
        </>
      );
    case 'groups': {
      const total = visual.groups * visual.each;
      return (
        <>
          <div className={styles.groups}>
            {repeat(visual.groups).map((g) => (
              <div key={g} className={styles.group}>
                <span className={styles.groupItems}>{repeat(visual.each).map((i) => <Emoji key={i}>{visual.emoji}</Emoji>)}</span>
                <small>{visual.holder} {g + 1}</small>
              </div>
            ))}
          </div>
          <Equation>
            {visual.mode === 'kali'
              ? <>{visual.groups} × {visual.each} = <b>{total}</b> {visual.unit}</>
              : <>{total} : {visual.groups} = <b>{visual.each}</b> {visual.unit} tiap {visual.holder}</>}
          </Equation>
        </>
      );
    }
    case 'grid100':
      return (
        <>
          <div className={styles.grid100} aria-hidden="true">{repeat(100).map((i) => <i key={i} className={i < visual.filled ? styles.cellOn : undefined} />)}</div>
          <Equation>{visual.filled}/100 = <b>{visual.filled}%</b></Equation>
        </>
      );
    case 'fraction':
      return (
        <div className={styles.pies}>
          {visual.items.map((f) => (
            <div key={`${f.num}/${f.den}`} className={styles.pieItem}>
              <Pie num={f.num} den={f.den} />
              <p><span className={styles.frac}><sup>{f.num}</sup>/<sub>{f.den}</sub></span> = <b>{percent(f.num, f.den)}%</b></p>
            </div>
          ))}
        </div>
      );
    case 'place':
      return (
        <div className={styles.placeRow}>
          {visual.numbers.map((n, i) => (
            <div key={n} className={styles.placeCell}>
              {i > 0 && <span className={styles.compare} aria-hidden="true">{visual.numbers[i - 1] > n ? '>' : visual.numbers[i - 1] < n ? '<' : '='}</span>}
              <Place n={n} />
            </div>
          ))}
        </div>
      );
    case 'box':
      return (
        <>
          <Box p={visual.p} l={visual.l} t={visual.t} />
          <Equation>{visual.name}: {visual.p} × {visual.l} × {visual.t} = <b>{visual.p * visual.l * visual.t} cm³</b></Equation>
        </>
      );
    case 'chain':
      return (
        <ol className={styles.chain}>
          {visual.items.map((item) => (
            <li key={item.text}>
              <span className={styles.chainIcon}><Emoji>{item.emoji}</Emoji></span>
              <strong>{item.text}</strong>
              {item.note && <small>{item.note}</small>}
            </li>
          ))}
        </ol>
      );
    case 'tiles':
      return (
        <ul className={styles.tiles} data-count={visual.items.length}>
          {visual.items.map((item) => (
            <li key={item.title} className={styles[`t_${item.tone}`]}>
              <Emoji className={styles.tileEmoji}>{item.emoji}</Emoji>
              <strong>{item.title}</strong>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      );
    case 'sort':
      return (
        <div className={styles.sort}>
          {[visual.left, visual.right].map((side) => (
            <section key={side.title} className={`${styles.bin} ${styles[`t_${side.tone}`]}`} aria-label={side.title}>
              <h4><Emoji>{side.emoji}</Emoji> {side.title}</h4>
              <ul>{side.items.map((item) => <li key={item.text}><Emoji>{item.emoji}</Emoji><span>{item.text}</span></li>)}</ul>
            </section>
          ))}
        </div>
      );
    case 'syllables':
      return (
        <ul className={styles.words}>
          {visual.words.map((w) => (
            <li key={w.parts.join('')}>
              <Emoji className={styles.wordEmoji}>{w.emoji}</Emoji>
              <span className={styles.parts}>
                {w.parts.map((part, i) => (
                  <span key={i} className={styles.partWrap}>
                    {i > 0 && <span className={styles.joiner} aria-hidden="true">{w.join ? '+' : '-'}</span>}
                    <span className={i % 2 ? styles.partB : styles.partA}>{part}</span>
                  </span>
                ))}
                {w.join && <><span className={styles.joiner} aria-hidden="true">=</span><strong className={styles.whole}>{w.parts.join('')}</strong></>}
              </span>
            </li>
          ))}
        </ul>
      );
    case 'sentences':
      return (
        <ul className={styles.sentences}>
          {visual.items.map((s) => (
            <li key={s.text}>
              <span className={styles.sentence}><b className={styles.cap}>{s.text.charAt(0)}</b>{s.text.slice(1)}<b className={styles.mark}>{s.mark}</b></span>
              <small>{s.use}</small>
            </li>
          ))}
        </ul>
      );
    case 'paragraph':
      return (
        <>
          <p className={styles.paragraph}>
            {visual.sentences.map((s) => <span key={s.text} className={s.main ? styles.main : styles.support}>{s.text} </span>)}
          </p>
          <p className={styles.legend}><span className={styles.main}>Ide pokok</span><span className={styles.support}>Kalimat penjelas</span></p>
        </>
      );
    case 'pairs':
      return (
        <ul className={styles.pairs}>
          {visual.items.map(([a, b]) => (
            <li key={a}><span>{a}</span><b aria-label={visual.sign === '=' ? 'sama dengan' : 'lawan kata'}>{visual.sign}</b><span>{b}</span></li>
          ))}
        </ul>
      );
    case 'solar':
      return (
        <div className={styles.solar}>
          <p className={styles.sun}><span aria-hidden="true" /> Matahari <small>bintang, pusat tata surya</small></p>
          <ol className={styles.planets}>
            {planets.map((pl) => (
              <li key={pl.name}>
                <span className={pl.ring ? `${styles.planet} ${styles.ring}` : styles.planet} style={{ '--size': `${pl.size}px`, '--color': pl.color } as CSSProperties} aria-hidden="true" />
                <small>{pl.name}</small>
              </li>
            ))}
          </ol>
        </div>
      );
    case 'breath':
      return (
        <div className={styles.breath}>
          <span className={styles.breathCircle} aria-hidden="true"><span className={styles.inhale}>Tarik</span><span className={styles.exhale}>Embuskan</span></span>
          <ol className={styles.breathSteps}><li>Tarik napas: 1, 2, 3, 4</li><li>Embuskan pelan: 1, 2, 3, 4</li><li>Ulangi tiga kali</li></ol>
        </div>
      );
  }
}

export function SdVisualFigure({ item }: { item: SdVisualAt }) {
  return (
    <figure className={styles.figure}>
      <div className={styles.head}><span className={styles.badge}>Lihat contohnya</span><strong>{item.title}</strong></div>
      <div className={styles.stage}><Body visual={item.visual} /></div>
      <figcaption>{item.caption}</figcaption>
    </figure>
  );
}
