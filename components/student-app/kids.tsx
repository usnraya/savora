// Original vector artwork for SAVORA Play: cheerful SD students, Asha, and sticker icons.
// Temporary stand-ins for the final 3D clay illustrations; same palette so they can be swapped.
import { Asha, type AshaPose } from '@/components/landing/art';

const ink = '#2B2A33';

export type Hair = 'short' | 'pigtails' | 'bob' | 'hijab' | 'curly';
export type KidPose = 'wave' | 'cheer' | 'book' | 'star' | 'trophy' | 'stand';

type KidProps = {
  hair?: Hair;
  skin?: string;
  hairColor?: string;
  pose?: KidPose;
  x?: number;
  y?: number;
  scale?: number;
  bottom?: 'shorts' | 'skirt';
  flip?: boolean;
};

function Star({ x, y, s = 1, fill = '#FFC93C' }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-9 2.600-3 9-2.800 4 1.400 5.600 8 0 4.400-5.600 8-4 1.400-9-2.800-2.600-3Z" fill={fill} stroke="#fff" strokeWidth="1.600" strokeLinejoin="round" paintOrder="stroke" />;
}

function Arm({ angle, sleeve = '#fff' }: { angle: number; sleeve?: string }) {
  return (
    <g transform={`rotate(${angle})`}>
      <rect x="-9" y="-4" width="18" height="40" rx="9" fill={sleeve} stroke="#D5E1F0" strokeWidth="1.500" />
    </g>
  );
}

function HairBack({ hair, color }: { hair: Hair; color: string }) {
  if (hair === 'pigtails') {
    return (
      <g fill={color}>
        <ellipse cx="22" cy="90" rx="16" ry="22" transform="rotate(14 22 90)" />
        <ellipse cx="138" cy="90" rx="16" ry="22" transform="rotate(-14 138 90)" />
      </g>
    );
  }
  if (hair === 'bob') return <path d="M26 70c-6 28 0 52 18 58l72 0c18-6 24-30 18-58Z" fill={color} />;
  return null;
}

function HairFront({ hair, color, skin }: { hair: Hair; color: string; skin: string }) {
  if (hair === 'hijab') return null;
  if (hair === 'curly') {
    return (
      <g fill={color}>
        {[[40, 50, 16], [58, 34, 17], [80, 28, 18], [102, 34, 17], [120, 50, 16], [48, 66, 12], [112, 66, 12]].map(([cx, cy, r]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={r} />)}
        <path d="M44 66c10-10 24-12 36-8 12-4 26-2 36 8-8-22-24-30-36-30S52 44 44 66Z" />
      </g>
    );
  }
  return (
    <g>
      <path d="M30 76C22 30 56 12 82 14c30 0 58 18 48 62-6-18-20-28-36-28-10-8-26-8-34 2-14 0-24 12-30 26Z" fill={color} />
      {hair === 'pigtails' && (
        <>
          <circle cx="30" cy="66" r="7" fill="#FF6B8B" />
          <circle cx="130" cy="66" r="7" fill="#FF6B8B" />
        </>
      )}
      {hair === 'short' && <path d="M84 14c8-8 20-8 26-2-8 0-14 2-18 6Z" fill={color} />}
      <circle cx="0" cy="0" r="0" fill={skin} />
    </g>
  );
}

// One cheerful SD student: big head, big shiny eyes, blushing cheeks, white shirt and red shorts or skirt.
export function Kid({ hair = 'short', skin = '#F0B48C', hairColor = '#2B2A33', pose = 'stand', x = 0, y = 0, scale = 1, bottom = 'shorts', flip = false }: KidProps) {
  const left = pose === 'cheer' || pose === 'book' || pose === 'trophy' ? (pose === 'cheer' ? 148 : -38) : 14;
  const right = pose === 'wave' || pose === 'cheer' || pose === 'star' ? -148 : pose === 'book' || pose === 'trophy' ? 38 : -14;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})${flip ? ' translate(-160 0)' : ''}`}>
      <ellipse cx="80" cy="222" rx="50" ry="8" fill="#172B4D" opacity=".12" />
      <g>
        <rect x="58" y="186" width="16" height="30" rx="8" fill={skin} />
        <rect x="86" y="186" width="16" height="30" rx="8" fill={skin} />
        <rect x="58" y="204" width="16" height="12" fill="#fff" />
        <rect x="86" y="204" width="16" height="12" fill="#fff" />
        <ellipse cx="64" cy="218" rx="14" ry="7" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
        <ellipse cx="96" cy="218" rx="14" ry="7" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
        <rect x="46" y="160" width="68" height="36" rx="14" fill={bottom === 'skirt' ? '#E5484D' : '#E5484D'} />
        {bottom === 'skirt' && <path d="M46 176c8 8 14 12 34 12s26-4 34-12v14c-8 8-14 8-34 8s-26 0-34-8Z" fill="#CF3A3F" />}
      </g>
      <g transform="translate(112 126)"><Arm angle={right} /></g>
      <g transform="translate(48 126)"><Arm angle={left} /></g>
      <rect x="44" y="112" width="72" height="62" rx="26" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      <rect x="57" y="116" width="7" height="44" rx="3.500" fill="#4F91E8" />
      <rect x="96" y="116" width="7" height="44" rx="3.500" fill="#4F91E8" />
      <path d="M68 112h24l-12 14Z" fill="#E5484D" />
      <path d="M76 124h8l3 22-7 6-7-6Z" fill="#E5484D" />
      {(pose === 'wave' || pose === 'stand') && <circle cx={pose === 'wave' ? 166 : 20} cy={pose === 'wave' ? 8 : 168} r="0" fill={skin} />}
      <HairBack hair={hair} color={hairColor} />
      {hair === 'hijab' ? (
        <>
          <ellipse cx="80" cy="76" rx="54" ry="56" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
          <path d="M30 98c4 24 22 34 50 34s46-10 50-34c-14 12-30 16-50 16s-36-4-50-16Z" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
          <ellipse cx="80" cy="78" rx="38" ry="40" fill={skin} />
        </>
      ) : (
        <>
          <circle cx="32" cy="82" r="9" fill={skin} />
          <circle cx="128" cy="82" r="9" fill={skin} />
          <circle cx="80" cy="74" r="48" fill={skin} />
        </>
      )}
      <HairFront hair={hair} color={hairColor} skin={skin} />
      <path d="M54 62q8-8 16-2M90 60q8-6 16 2" fill="none" stroke={hairColor === '#2B2A33' ? '#3a3944' : hairColor} strokeWidth="3.200" strokeLinecap="round" />
      <ellipse cx="64" cy="78" rx="7.500" ry="10" fill={ink} />
      <ellipse cx="96" cy="78" rx="7.500" ry="10" fill={ink} />
      <circle cx="67" cy="74" r="3.200" fill="#fff" />
      <circle cx="99" cy="74" r="3.200" fill="#fff" />
      <circle cx="62" cy="82" r="1.500" fill="#fff" />
      <circle cx="94" cy="82" r="1.500" fill="#fff" />
      <circle cx="50" cy="96" r="8" fill="#FF8FAE" opacity=".6" />
      <circle cx="110" cy="96" r="8" fill="#FF8FAE" opacity=".6" />
      <path d="M67 96q13 16 26 0Z" fill="#8A2B3D" />
      <ellipse cx="80" cy="104" rx="7.500" ry="4" fill="#FF8FAE" />
      <path d="M67 96h26" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      {pose === 'book' && (
        <g>
          <rect x="46" y="136" width="68" height="40" rx="6" fill="#FFC93C" stroke="#E2A60E" strokeWidth="2" />
          <rect x="51" y="141" width="28" height="30" rx="3" fill="#fff" />
          <rect x="81" y="141" width="28" height="30" rx="3" fill="#fff" />
          <path d="M56 150h18M56 158h12M86 150h18M86 158h12" stroke="#8EC1FA" strokeWidth="3" strokeLinecap="round" />
          <circle cx="48" cy="164" r="8" fill={skin} />
          <circle cx="112" cy="164" r="8" fill={skin} />
        </g>
      )}
      {pose === 'trophy' && (
        <g transform="translate(52 120)">
          <rect x="22" y="44" width="12" height="14" fill="#FFC93C" />
          <rect x="12" y="56" width="32" height="10" rx="4" fill="#9AA9BE" />
          <path d="M8 4h40v20c0 14-9 22-20 22S8 38 8 24Z" fill="#FFC93C" stroke="#E2A60E" strokeWidth="2" />
          <Star x={28} y={24} s={1.500} fill="#fff" />
          <circle cx="2" cy="40" r="8" fill={skin} />
          <circle cx="54" cy="40" r="8" fill={skin} />
        </g>
      )}
    </g>
  );
}

function Hand({ x, y, skin = '#F0B48C' }: { x: number; y: number; skin?: string }) {
  return <circle cx={x} cy={y} r="8" fill={skin} />;
}

function Cloud({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o} fill="#fff">
      <circle cx="20" cy="22" r="16" /><circle cx="42" cy="14" r="20" /><circle cx="66" cy="22" r="15" /><rect x="8" y="22" width="70" height="16" rx="8" />
    </g>
  );
}

function Rainbow({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const bands = ['#FF6B8B', '#FFB347', '#FFD93D', '#6BCB77', '#4F91E8'];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round" opacity=".9">
      {bands.map((c, i) => <path key={c} d={`M${6 + i * 7} 80A${70 - i * 7} ${70 - i * 7} 0 0 1 ${146 - i * 7} 80`} stroke={c} strokeWidth="7" />)}
    </g>
  );
}

function Frame({ label, viewBox, children }: { label: string; viewBox: string; children: React.ReactNode }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} width="100%" height="100%" preserveAspectRatio="xMidYMax meet" style={{ display: 'block' }}>
      {children}
    </svg>
  );
}

export function HomeScene() {
  return (
    <Frame viewBox="0 0 260 220" label="Ilustrasi dua pelajar SD yang riang bersama Asha di antara awan dan bintang">
      <Cloud x={4} y={14} s={0.8} /><Cloud x={168} y={4} s={0.7} o={0.9} />
      <Rainbow x={86} y={34} s={0.9} />
      <ellipse cx="130" cy="214" rx="124" ry="10" fill="#BFE3C2" />
      <Kid hair="pigtails" skin="#F0B48C" hairColor="#3B2A22" pose="wave" x={2} y={52} scale={0.72} bottom="skirt" />
      <Kid hair="short" skin="#C98F63" hairColor="#1F1F26" pose="cheer" x={132} y={50} scale={0.72} />
      <g transform="translate(96 74) scale(.42)"><Asha pose="welcome" /></g>
      <Star x={30} y={46} s={1.400} /><Star x={236} y={74} s={1.200} fill="#FF8FAE" /><Star x={118} y={22} s={1} fill="#8B7CE8" />
    </Frame>
  );
}

export function LearnScene() {
  return (
    <Frame viewBox="0 0 260 200" label="Ilustrasi pelajar SD membaca buku di dekat tumpukan buku warna-warni">
      <Cloud x={150} y={6} s={0.7} /><Star x={30} y={30} s={1.300} /><Star x={236} y={78} s={1} fill="#FF8FAE" />
      <ellipse cx="130" cy="196" rx="118" ry="8" fill="#BFE3C2" />
      <Kid hair="bob" skin="#E2A97E" hairColor="#2B2A33" pose="book" x={22} y={20} scale={0.74} bottom="skirt" />
      <g transform="translate(150 118)">
        <rect x="0" y="52" width="92" height="16" rx="5" fill="#4F91E8" /><rect x="6" y="36" width="82" height="16" rx="5" fill="#FFC93C" /><rect x="2" y="20" width="86" height="16" rx="5" fill="#FF8FAE" />
        <rect x="10" y="2" width="70" height="18" rx="5" fill="#6BCB77" />
      </g>
      <g transform="translate(158 56) scale(.34)"><Asha pose="learning" /></g>
    </Frame>
  );
}

export function PlayScene() {
  return (
    <Frame viewBox="0 0 260 180" label="Ilustrasi pelajar SD bersorak bersama Asha dengan bintang dan piala">
      <Cloud x={6} y={10} s={0.7} /><Star x={228} y={30} s={1.600} /><Star x={26} y={90} s={1.100} fill="#8B7CE8" />
      <ellipse cx="130" cy="176" rx="118" ry="8" fill="#BFE3C2" />
      <Kid hair="curly" skin="#B97A52" hairColor="#2B2A33" pose="cheer" x={20} y={8} scale={0.7} />
      <g transform="translate(140 22) scale(.5)"><Asha pose="celebrate" /></g>
    </Frame>
  );
}

export function AchieveScene() {
  return (
    <Frame viewBox="0 0 260 180" label="Ilustrasi pelajar SD memegang piala dengan bintang berkilau">
      <Star x={30} y={30} s={1.500} /><Star x={230} y={26} s={1.200} fill="#FF8FAE" /><Star x={206} y={104} s={1} fill="#8B7CE8" />
      <ellipse cx="130" cy="176" rx="118" ry="8" fill="#BFE3C2" />
      <Kid hair="pigtails" skin="#F0B48C" hairColor="#3B2A22" pose="trophy" x={34} y={10} scale={0.72} bottom="skirt" />
      <g transform="translate(150 50) scale(.46)"><Asha pose="celebrate" /></g>
    </Frame>
  );
}

export function HelpScene() {
  return (
    <Frame viewBox="0 0 260 190" label="Ilustrasi dua pelajar SD saling mendukung bersama Asha yang membawa hati">
      <Cloud x={160} y={4} s={0.7} /><Star x={30} y={30} s={1.100} />
      <ellipse cx="130" cy="186" rx="118" ry="8" fill="#BFE3C2" />
      <Kid hair="hijab" skin="#E2A97E" pose="stand" x={14} y={26} scale={0.68} bottom="skirt" />
      <Kid hair="short" skin="#C98F63" hairColor="#1F1F26" pose="wave" x={92} y={34} scale={0.62} />
      <g transform="translate(180 54) scale(.4)"><Asha pose="support" /></g>
    </Frame>
  );
}

export function FaceAvatar({ hair = 'short', skin = '#F0B48C', hairColor = '#2B2A33' }: { hair?: Hair; skin?: string; hairColor?: string }) {
  return (
    <svg viewBox="14 0 132 132" role="img" aria-label="Wajah pelajar SD yang tersenyum" width="100%" height="100%" style={{ display: 'block' }}>
      <rect x="0" y="0" width="160" height="140" fill="#CFE4FF" />
      <g transform="translate(0 4)">
        <HairBack hair={hair} color={hairColor} />
        <circle cx="32" cy="82" r="9" fill={skin} /><circle cx="128" cy="82" r="9" fill={skin} />
        <circle cx="80" cy="74" r="48" fill={skin} />
        <HairFront hair={hair} color={hairColor} skin={skin} />
        <ellipse cx="64" cy="78" rx="7.500" ry="10" fill={ink} /><ellipse cx="96" cy="78" rx="7.500" ry="10" fill={ink} />
        <circle cx="67" cy="74" r="3.200" fill="#fff" /><circle cx="99" cy="74" r="3.200" fill="#fff" />
        <circle cx="50" cy="96" r="8" fill="#FF8FAE" opacity=".6" /><circle cx="110" cy="96" r="8" fill="#FF8FAE" opacity=".6" />
        <path d="M67 96q13 16 26 0Z" fill="#8A2B3D" /><ellipse cx="80" cy="104" rx="7.500" ry="4" fill="#FF8FAE" />
      </g>
    </svg>
  );
}

// Glossy sticker icons for tiles and lists (64x64, decorative).
export type StickerName = 'book' | 'game' | 'trophy' | 'hearts' | 'ring' | 'target' | 'calc' | 'abc' | 'leaf' | 'globe' | 'flag' | 'shield' | 'gift' | 'medal' | 'lock' | 'star' | 'alert' | 'users';

export function Sticker({ name, size = 56 }: { name: StickerName; size?: number }) {
  const shine = <ellipse cx="22" cy="14" rx="9" ry="4" fill="#fff" opacity=".55" transform="rotate(-24 22 14)" />;
  const body = (() => {
    switch (name) {
      case 'book':
        return <><path d="M6 16c10-4 20-2 26 4v34c-6-6-16-8-26-4Z" fill="#4F91E8" /><path d="M58 16c-10-4-20-2-26 4v34c6-6 16-8 26-4Z" fill="#7DB4F5" /><path d="M12 24c6-1 12 0 16 3M12 32c6-1 12 0 16 3M52 24c-6-1-12 0-16 3M52 32c-6-1-12 0-16 3" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" /></>;
      case 'game':
        return <><rect x="4" y="18" width="56" height="30" rx="15" fill="#8B7CE8" /><rect x="4" y="18" width="56" height="12" rx="6" fill="#A99DF0" /><path d="M18 26v14M11 33h14" stroke="#fff" strokeWidth="4" strokeLinecap="round" /><circle cx="43" cy="30" r="4" fill="#FFC93C" /><circle cx="51" cy="37" r="4" fill="#FF6B8B" /></>;
      case 'trophy':
        return <><path d="M16 8h32v18c0 10-7 16-16 16S16 36 16 26Z" fill="#FFC93C" /><path d="M16 14H6c0 12 4 18 12 20M48 14h10c0 12-4 18-12 20" fill="none" stroke="#F5A623" strokeWidth="4" strokeLinecap="round" /><rect x="28" y="40" width="8" height="8" fill="#F5A623" /><rect x="18" y="48" width="28" height="9" rx="3" fill="#9AA9BE" /><path d="M32 14l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff" /></>;
      case 'hearts':
        return <><path d="M22 52C6 40 4 28 10 21c5-6 13-4 16 2 3-6 12-8 17-2 6 7 3 19-12 31Z" fill="#FF6B8B" /><path d="M44 46c-10-8-12-14-9-19 3-4 8-3 10 1 2-4 8-5 11-1 4 5 2 12-12 19Z" fill="#FFB3C6" transform="translate(2 -6)" /></>;
      case 'ring':
        return <><circle cx="32" cy="32" r="26" fill="#fff" /><circle cx="32" cy="32" r="26" fill="none" stroke="#E5484D" strokeWidth="10" strokeDasharray="20 20" /><circle cx="32" cy="32" r="26" fill="none" stroke="#fff" strokeWidth="10" strokeDasharray="20 20" strokeDashoffset="20" /><circle cx="32" cy="32" r="12" fill="#fff" stroke="#E2ECF8" strokeWidth="2" /></>;
      case 'target':
        return <><circle cx="32" cy="32" r="26" fill="#FF6B8B" /><circle cx="32" cy="32" r="18" fill="#fff" /><circle cx="32" cy="32" r="11" fill="#FF6B8B" /><circle cx="32" cy="32" r="5" fill="#fff" /><path d="M32 32l24-24M50 6l6 0 0 6" stroke="#172B4D" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round" fill="none" /></>;
      case 'calc':
        return <><rect x="10" y="6" width="44" height="52" rx="10" fill="#FFC93C" /><rect x="16" y="12" width="32" height="12" rx="4" fill="#fff" /><g fill="#fff"><circle cx="21" cy="34" r="4" /><circle cx="32" cy="34" r="4" /><circle cx="43" cy="34" r="4" /><circle cx="21" cy="46" r="4" /><circle cx="32" cy="46" r="4" /><circle cx="43" cy="46" r="4" /></g></>;
      case 'abc':
        return <><rect x="6" y="8" width="52" height="48" rx="12" fill="#A99DF0" /><text x="32" y="43" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontSize="25" fontWeight="700" fill="#fff">ABC</text></>;
      case 'leaf':
        return <><circle cx="32" cy="32" r="27" fill="#BDEBC9" /><path d="M32 52V30" stroke="#2F9E5B" strokeWidth="4" strokeLinecap="round" /><path d="M32 34C20 34 14 26 14 16c12 0 18 6 18 18Z" fill="#3DBB6D" /><path d="M32 30c0-12 6-18 18-18 0 10-6 18-18 18Z" fill="#6BCB77" /></>;
      case 'globe':
        return <><circle cx="32" cy="32" r="26" fill="#4F91E8" /><path d="M16 22c6-2 10 2 12 8s-2 8-6 10-8-2-8-8Zm22-10c6 0 12 4 10 10s-8 6-10 2-2-8 0-12Zm-2 26c6-2 12 2 10 8-4 4-10 2-12-2Z" fill="#6BCB77" /><circle cx="32" cy="32" r="26" fill="none" stroke="#fff" strokeWidth="3" opacity=".5" /></>;
      case 'flag':
        return <><rect x="10" y="6" width="6" height="52" rx="3" fill="#9AA9BE" /><path d="M16 10h38l-8 14 8 14H16Z" fill="#E5484D" /><path d="M32 16l2.500 5 5.500.8-4 4 1 5.500-5-2.600-5 2.600 1-5.500-4-4 5.500-.8Z" fill="#fff" /></>;
      case 'shield':
        return <><path d="M32 4c8 6 16 7 22 8v20c0 14-10 22-22 28C20 54 10 46 10 32V12c6-1 14-2 22-8Z" fill="#4F91E8" /><path d="M32 10c6 4 12 6 16 7v15c0 10-7 16-16 21-9-5-16-11-16-21V17c4-1 10-3 16-7Z" fill="#7DB4F5" /><path d="M22 32l8 8 14-16" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></>;
      case 'gift':
        return <><rect x="8" y="26" width="48" height="30" rx="6" fill="#FF6B8B" /><rect x="6" y="18" width="52" height="12" rx="5" fill="#FF8FAE" /><rect x="28" y="18" width="8" height="38" fill="#FFD93D" /><path d="M32 18c-8-12-20-8-14-2s14 2 14 2Zm0 0c8-12 20-8 14-2s-14 2-14 2Z" fill="#FFD93D" /></>;
      case 'medal':
        return <><path d="M18 4h10l4 16-8 4Zm28 0H36l-4 16 8 4Z" fill="#4F91E8" /><circle cx="32" cy="40" r="19" fill="#FFC93C" /><circle cx="32" cy="40" r="13" fill="#FFD93D" stroke="#F5A623" strokeWidth="2" /><path d="M32 31l3 6 6.500 1-4.700 4.500 1.100 6.500-5.900-3-5.900 3 1.100-6.500-4.700-4.500 6.500-1Z" fill="#fff" /></>;
      case 'lock':
        return <><path d="M20 28v-6a12 12 0 0 1 24 0v6" fill="none" stroke="#9AA9BE" strokeWidth="6" strokeLinecap="round" /><rect x="12" y="28" width="40" height="30" rx="8" fill="#B8C4D4" /><circle cx="32" cy="42" r="4.500" fill="#fff" /></>;
      case 'star':
        return <path d="M32 4l8 18 20 2-15 13 5 19-18-10-18 10 5-19L4 24l20-2Z" fill="#FFC93C" stroke="#F5A623" strokeWidth="2.500" strokeLinejoin="round" />;
      case 'alert':
        return <><path d="M32 4c8 6 16 7 22 8v20c0 14-10 22-22 28C20 54 10 46 10 32V12c6-1 14-2 22-8Z" fill="#FF6B8B" /><rect x="29" y="17" width="6" height="22" rx="3" fill="#fff" /><circle cx="32" cy="47" r="4" fill="#fff" /></>;
      case 'users':
        return <><circle cx="22" cy="22" r="11" fill="#F0B48C" /><path d="M4 56c0-14 8-20 18-20s18 6 18 20Z" fill="#6BCB77" /><circle cx="44" cy="26" r="9" fill="#C98F63" /><path d="M30 56c0-12 6-17 14-17s14 5 14 17Z" fill="#4F91E8" /></>;
    }
  })();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" style={{ display: 'block', filter: 'drop-shadow(0 4px 0 rgb(23 43 77 / .12))' }}>
      {body}
      {['book', 'game', 'trophy', 'calc', 'abc', 'target', 'gift', 'shield'].includes(name) && shine}
    </svg>
  );
}

export type { AshaPose };
void Hand;
