// Original SVG artwork for SMP (white shirt, blue trousers/skirt). No real children or external images.
import { Asha } from '@/components/landing/art';

type Grade = 'smp' | 'sma';
const bottomColor: Record<Grade, string> = { smp: '#2F5FA7', sma: '#7B8799' };

function Teen({ x, y, skirt = false, hijab = false, skin = '#D49A70', grade = 'smp' }: { x: number; y: number; skirt?: boolean; hijab?: boolean; skin?: string; grade?: Grade }) {
  const bottom = bottomColor[grade];
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="50" cy="196" rx="43" ry="7" fill="#172B4D" opacity=".12" />
      {skirt ? <path d="M25 130h50l8 36H17Z" fill={bottom} /> : <rect x="25" y="130" width="50" height="56" rx="10" fill={bottom} />}
      <rect x="30" y="170" width="13" height="18" rx="6" fill={skirt ? skin : bottom} /><rect x="57" y="170" width="13" height="18" rx="6" fill={skirt ? skin : bottom} />
      <ellipse cx="36" cy="190" rx="13" ry="6" fill="#26354A" /><ellipse cx="64" cy="190" rx="13" ry="6" fill="#26354A" />
      <rect x="18" y="77" width="64" height="64" rx="22" fill="#fff" stroke="#CEDCEF" strokeWidth="2" />
      <path d="M42 78h16l-8 21Z" fill={bottom} /><path d="M47 98h6l4 22-7 6-7-6Z" fill={bottom} />
      <rect x="8" y="84" width="14" height="48" rx="7" fill="#fff" stroke="#CEDCEF" strokeWidth="2" /><rect x="78" y="84" width="14" height="48" rx="7" fill="#fff" stroke="#CEDCEF" strokeWidth="2" />
      <circle cx="15" cy="136" r="7" fill={skin} /><circle cx="85" cy="136" r="7" fill={skin} />
      {hijab ? <><ellipse cx="50" cy="49" rx="38" ry="41" fill="#fff" stroke="#CEDCEF" strokeWidth="2" /><path d="M14 64c3 22 16 32 36 32s33-10 36-32Z" fill="#fff" stroke="#CEDCEF" strokeWidth="2" /><ellipse cx="50" cy="50" rx="27" ry="29" fill={skin} /></> : <><circle cx="50" cy="48" r="32" fill={skin} /><path d="M18 47C16 22 32 12 50 12s34 10 32 35C72 33 59 29 50 29S28 33 18 47Z" fill="#283041" /></>}
      <circle cx="40" cy="50" r="3.5" fill="#283041" /><circle cx="60" cy="50" r="3.5" fill="#283041" /><path d="M42 61q8 7 16 0" fill="none" stroke="#283041" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  );
}

export function TeenScene({ kind = 'home', grade = 'smp' }: { kind?: 'home' | 'learning' | 'community' | 'help' | 'explore'; grade?: Grade }) {
  return (
    <svg viewBox="0 0 300 220" role="img" aria-label={grade === 'smp' ? 'Ilustrasi pelajar SMP berseragam putih biru bersama Asha' : 'Ilustrasi pelajar SMA berseragam putih abu-abu bersama Asha'} width="100%" height="100%" style={{ display: 'block' }}>
      <circle cx="150" cy="108" r="92" fill="#fff" opacity=".45" /><circle cx="246" cy="48" r="25" fill="#FFE5A0" /><circle cx="48" cy="74" r="18" fill="#FFDCE8" />
      <ellipse cx="150" cy="211" rx="135" ry="8" fill="#B9D9F8" />
      <Teen x={28} y={18} skin="#C98F63" grade={grade} />
      <Teen x={164} y={18} skirt hijab skin="#E2A97E" grade={grade} />
      <g transform="translate(107 90) scale(.42)"><Asha pose={kind === 'help' ? 'support' : kind === 'learning' ? 'learning' : kind === 'explore' ? 'future' : 'welcome'} /></g>
      <path d="M255 105l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1Z" fill="#FFC93C" />
    </svg>
  );
}
