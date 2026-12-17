import { ArrowRight, Check, CircleCheck, Lightbulb, TriangleAlert, X } from 'lucide-react';
import { LessonBalance } from './lesson-balance';
import { LessonLab } from './lesson-lab';
import { Formula, Rich } from './formula';
import type { StepBlock } from '@/lib/learning/lesson-steps';
import styles from './teen.module.css';

type Of<K extends StepBlock['kind']> = Extract<StepBlock, { kind: K }>;

function Solve({ block }: { block: Of<'solve'> }) {
  return (
    <div className={styles.solve}>
      {block.label && <p className={styles.blockLabel}>{block.label}</p>}
      <ol>
        {block.steps.map((step, i) => (
          <li key={step.title}>
            <span className={styles.solveNo} aria-hidden="true">{i + 1}</span>
            <span className={styles.solveText}><small>Langkah {i + 1}</small><strong>{step.title}</strong></span>
            <Formula value={step.formula} />
          </li>
        ))}
      </ol>
      <p className={styles.solveCheck}><CircleCheck size={18} aria-hidden="true" /> {block.check}</p>
    </div>
  );
}

function Examples({ block }: { block: Of<'examples'> }) {
  return (
    <div className={styles.blockBox}>
      <p className={styles.blockLabel}>{block.label}</p>
      <ul className={styles.exampleList}>
        {block.items.map((item, i) => (
          <li key={i}>
            <span className={styles.exampleTag}>{item.tag}</span>
            <p>{item.text}</p>
            {item.note && <small>{item.note}</small>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Compare({ block }: { block: Of<'compare'> }) {
  return (
    <div className={styles.compare}>
      <section className={styles.compareBad} aria-label={block.bad.title}>
        <h4><X size={15} strokeWidth={3} aria-hidden="true" /> {block.bad.title}</h4>
        <ul>{block.bad.items.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section className={styles.compareGood} aria-label={block.good.title}>
        <h4><Check size={15} strokeWidth={3} aria-hidden="true" /> {block.good.title}</h4>
        <ul>{block.good.items.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
    </div>
  );
}

function Flow({ block }: { block: Of<'flow'> }) {
  return (
    <div className={styles.blockBox}>
      <p className={styles.blockLabel}>{block.label}</p>
      <ul className={styles.flowList}>
        {block.rows.map((row) => (
          <li key={row.name}>
            <strong>{row.name}</strong>
            <span className={styles.sr}>: {row.chain.join(' menjadi ')}</span>
            <span className={styles.flowChain} aria-hidden="true">
              {row.chain.map((part, i) => (
                <span key={part} className={styles.flowPart}>
                  {i > 0 && <ArrowRight size={14} className={styles.flowArrow} />}
                  <span className={styles.flowChip}>{part}</span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// A falling ball: potential energy turns into kinetic energy on the way down.
function Energy() {
  const rows = [
    { place: 'Di atas, masih diam', ep: 100, ek: 0 },
    { place: 'Di tengah, sedang jatuh', ep: 50, ek: 50 },
    { place: 'Sesaat sebelum menyentuh lantai', ep: 0, ek: 100 },
  ];
  return (
    <figure className={styles.blockBox}>
      <p className={styles.blockLabel}>Bola yang jatuh</p>
      <ol className={styles.energyList}>
        {rows.map((row) => (
          <li key={row.place}>
            <span className={styles.energyBall} aria-hidden="true" />
            <div>
              <strong>{row.place}</strong>
              <span className={styles.energyBar}><small>Potensial</small><span><span className={styles.energyEp} style={{ width: `${row.ep}%` }} /></span><b>{row.ep}%</b></span>
              <span className={styles.energyBar}><small>Kinetik</small><span><span className={styles.energyEk} style={{ width: `${row.ek}%` }} /></span><b>{row.ek}%</b></span>
            </div>
          </li>
        ))}
      </ol>
      <figcaption className={styles.blockCaption}>Jumlah keduanya selalu 100%: energinya hanya berpindah bentuk.</figcaption>
    </figure>
  );
}

function Ph({ block }: { block: Of<'ph'> }) {
  return (
    <figure className={styles.blockBox}>
      <p className={styles.blockLabel}>Skala pH</p>
      <div className={styles.phScale} aria-hidden="true">
        <div className={styles.phBar} />
        {block.markers.map((m) => <span key={m.label} className={styles.phPin} style={{ left: `${(m.value / 14) * 100}%` }}>{m.value}</span>)}
        <div className={styles.phTicks}><span>0</span><span>7</span><span>14</span></div>
        <div className={styles.phZones}><span>Asam</span><span>Netral</span><span>Basa</span></div>
      </div>
      <ul className={styles.phLegend}>
        {block.markers.map((m) => <li key={m.label}><b>pH {m.value}</b> {m.label} <span>({m.value < 7 ? 'asam' : m.value === 7 ? 'netral' : 'basa'})</span></li>)}
      </ul>
    </figure>
  );
}

// A small coordinate plane with one or more straight lines y = mx + c.
function Graph({ block }: { block: Of<'graph'> }) {
  const [x0, x1, y0, y1] = [-1, 6, -1, 9];
  const [w, h, left, top, right, bottom] = [300, 240, 26, 12, 12, 22];
  const sx = (x: number) => left + ((x - x0) / (x1 - x0)) * (w - left - right);
  const sy = (y: number) => top + ((y1 - y) / (y1 - y0)) * (h - top - bottom);
  const segment = ({ m, c }: { m: number; c: number }) => {
    let [a, b] = [x0, x1];
    if (m !== 0) {
      const [p, q] = [(y0 - c) / m, (y1 - c) / m].sort((u, v) => u - v);
      [a, b] = [Math.max(a, p), Math.min(b, q)];
    }
    return { a, b, ya: m * a + c, yb: m * b + c };
  };
  const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const ys = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  const description = `Grafik ${block.lines.map((l) => l.label).join(' dan ')}. ${block.caption}`;
  return (
    <figure className={styles.blockBox}>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.graphArt} role="img" aria-label={description}>
        {xs.map((x) => <line key={`x${x}`} x1={sx(x)} x2={sx(x)} y1={sy(y0)} y2={sy(y1)} className={x === 0 ? styles.graphAxis : styles.graphGrid} />)}
        {ys.map((y) => <line key={`y${y}`} y1={sy(y)} y2={sy(y)} x1={sx(x0)} x2={sx(x1)} className={y === 0 ? styles.graphAxis : styles.graphGrid} />)}
        {xs.filter((x) => x > 0).map((x) => <text key={`lx${x}`} x={sx(x)} y={sy(0) + 14} className={styles.graphTick} textAnchor="middle">{x}</text>)}
        {ys.filter((y) => y > 0 && y % 2 === 0).map((y) => <text key={`ly${y}`} x={sx(0) - 6} y={sy(y) + 4} className={styles.graphTick} textAnchor="end">{y}</text>)}
        <text x={sx(x1) - 2} y={sy(0) - 6} className={styles.graphName} textAnchor="end">x</text>
        <text x={sx(0) + 6} y={sy(y1) + 10} className={styles.graphName}>y</text>
        {block.lines.map((line, i) => {
          const s = segment(line);
          return (
            <g key={line.label} className={i === 0 ? styles.graphLine : styles.graphLineAlt}>
              <line x1={sx(s.a)} y1={sy(s.ya)} x2={sx(s.b)} y2={sy(s.yb)} />
              <circle cx={sx(0)} cy={sy(line.c)} r={5} />
            </g>
          );
        })}
      </svg>
      <ul className={styles.graphLegend} aria-hidden="true">
        {block.lines.map((line, i) => <li key={line.label}><span className={i === 0 ? styles.swatch : styles.swatchAlt} />{line.label}</li>)}
      </ul>
      <figcaption className={styles.blockCaption}>{block.caption}</figcaption>
    </figure>
  );
}

// Positions of a moving object at t = 0..3 s: equal gaps (GLB) versus growing gaps (GLBB).
function Motion() {
  const glb = [0, 1, 2, 3].map((t) => 20 + (t / 3) * 280);
  const glbb = [0, 1, 2, 3].map((t) => 20 + (t * t / 9) * 280);
  const track = (label: string, y: number, xs: number[], alt: boolean) => (
    <g className={alt ? styles.motionAlt : styles.motionMain}>
      <text x={20} y={y - 18} className={styles.motionLabel}>{label}</text>
      <line x1={20} x2={300} y1={y} y2={y} className={styles.motionTrack} />
      {xs.map((x, t) => <g key={t}><circle cx={x} cy={y} r={11} /><text x={x} y={y + 4} textAnchor="middle" className={styles.motionNo}>{t}</text></g>)}
    </g>
  );
  return (
    <figure className={styles.blockBox}>
      <svg viewBox="0 0 320 150" className={styles.graphArt} role="img" aria-label="Diagram posisi benda setiap detik. GLB: jarak antartitik selalu sama. GLBB: jarak antartitik makin jauh karena kecepatannya bertambah.">
        {track('GLB: jarak tiap detik sama', 50, glb, false)}
        {track('GLBB: jarak tiap detik makin jauh', 122, glbb, true)}
      </svg>
      <figcaption className={styles.blockCaption}>Angka di dalam titik menunjukkan detik ke-0 sampai ke-3.</figcaption>
    </figure>
  );
}

function Table({ block }: { block: Of<'table'> }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.lessonTable}>
        <caption>{block.label}</caption>
        <thead><tr>{block.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row.join('|')}>{row.map((cell, i) => i === 0 ? <th key={i} scope="row">{cell}</th> : <td key={i}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Checklist({ block }: { block: Of<'checklist'> }) {
  return (
    <div className={styles.blockBox}>
      <p className={styles.blockLabel}>{block.label}</p>
      <ol className={styles.checkList}>
        {block.items.map((item) => (
          <li key={item.title}>
            <span className={styles.checkIcon} aria-hidden="true"><Check size={13} strokeWidth={3} /></span>
            <div><strong>{item.title}</strong>{item.text && <p>{item.text}</p>}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Meter({ block }: { block: Of<'meter'> }) {
  return (
    <div className={styles.blockBox}>
      <p className={styles.blockLabel}>{block.label}</p>
      <ul className={styles.meterList}>
        {block.items.map((item) => (
          <li key={item.word}>
            <strong lang="en">{item.word}</strong>
            <span className={styles.meterBar} aria-hidden="true"><span style={{ width: `${Math.max(item.value, 3)}%` }} /></span>
            <span>{item.meaning}<span className={styles.sr}> ({item.value}%)</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chat({ block }: { block: Of<'chat'> }) {
  return (
    <div className={styles.chatBox}>
      <p className={styles.blockLabel}>{block.label}</p>
      <ol className={styles.chatList}>
        {block.messages.map((msg) => (
          <li key={msg.text} className={msg.from === 'me' ? styles.chatMe : styles.chatThem}>
            <span className={styles.sr}>{msg.from === 'me' ? 'Kamu: ' : 'Akun asing: '}</span>
            <p>{msg.text}</p>
            {msg.flag && <small className={styles.chatFlag}><TriangleAlert size={13} aria-hidden="true" /> Tanda bahaya: {msg.flag}</small>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LessonBlock({ block }: { block: StepBlock }) {
  switch (block.kind) {
    case 'formula':
      return <div className={styles.formulaBox}><span className={styles.formulaLabel}>{block.label}</span><Formula value={block.formula} /></div>;
    case 'balance': return <LessonBalance />;
    case 'lab': return <LessonLab name={block.name} />;
    case 'solve': return <Solve block={block} />;
    case 'examples': return <Examples block={block} />;
    case 'compare': return <Compare block={block} />;
    case 'flow': return <Flow block={block} />;
    case 'energy': return <Energy />;
    case 'ph': return <Ph block={block} />;
    case 'graph': return <Graph block={block} />;
    case 'motion': return <Motion />;
    case 'table': return <Table block={block} />;
    case 'checklist': return <Checklist block={block} />;
    case 'meter': return <Meter block={block} />;
    case 'chat': return <Chat block={block} />;
    case 'tip':
      return <p className={styles.tipBox}><Lightbulb size={18} aria-hidden="true" /><span><Rich text={block.text} /></span></p>;
  }
}
