// Temporary original vector artwork. The final brief asks for 3D clay illustrations (WebP);
// those are not produced yet. These SVG components keep the same palette and characters
// so the real assets can replace them without changing the page layout.

type Level = "sd" | "smp" | "sma";

const outfit: Record<Level, { bottom: string; short: boolean }> = {
  sd: { bottom: "#D6403F", short: true },
  smp: { bottom: "#2F5FA7", short: false },
  sma: { bottom: "#7B8799", short: false },
};

const ink = "#172B4D";

function StarShape({ x, y, s = 1, fill = "#FFC93C" }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-8 2.200-2.700 8-2.500 3.500 1.100 5 6.800 0 3.600-5 6.800-3.500 1.100-8-2.500-2.200-2.700Z" fill={fill} stroke={fill} strokeWidth="1.600" strokeLinejoin="round" />
  );
}

export type AshaPose = "welcome" | "learning" | "support" | "celebrate" | "future";

// Asha: rounded sky-blue shield, oval eyes, tiny limbs, yellow star. Flat "clay" shading with two tones.
export function Asha({ pose = "welcome", x = 0, y = 0, scale = 1 }: { pose?: AshaPose; x?: number; y?: number; scale?: number }) {
  const armUp = pose === "celebrate";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="100" cy="206" rx="58" ry="9" fill={ink} opacity=".12" />
      <rect x="68" y="186" width="26" height="16" rx="8" fill="#5E9DEB" />
      <rect x="106" y="186" width="26" height="16" rx="8" fill="#5E9DEB" />
      {pose === "welcome" ? (
        <>
          <rect x="14" y="108" width="26" height="14" rx="7" fill="#6FAAF0" />
          <rect x="168" y="62" width="14" height="40" rx="7" fill="#6FAAF0" transform="rotate(22 175 100)" />
        </>
      ) : armUp ? (
        <>
          <rect x="12" y="56" width="14" height="40" rx="7" fill="#6FAAF0" transform="rotate(-24 20 96)" />
          <rect x="174" y="56" width="14" height="40" rx="7" fill="#6FAAF0" transform="rotate(24 180 96)" />
        </>
      ) : (
        <>
          <rect x="14" y="116" width="26" height="14" rx="7" fill="#6FAAF0" />
          <rect x="160" y="116" width="26" height="14" rx="7" fill="#6FAAF0" />
        </>
      )}
      <path d="M100 14c28 16 56 20 72 22v64c0 50-28 82-72 100C56 182 28 150 28 100V36c16-2 44-6 72-22Z" fill="#8EC1FA" />
      <path d="M172 36v64c0 50-28 82-72 100 40-38 58-66 58-104 0-26 4-46 14-60Z" fill="#6FAAF0" opacity=".55" />
      <path d="M44 46c20-4 38-10 54-22-14 14-30 24-54 32V46Z" fill="#fff" opacity=".35" />
      <ellipse cx="78" cy="98" rx="9" ry="12.500" fill={ink} />
      <ellipse cx="122" cy="98" rx="9" ry="12.500" fill={ink} />
      <circle cx="81" cy="93" r="3" fill="#fff" />
      <circle cx="125" cy="93" r="3" fill="#fff" />
      <circle cx="62" cy="120" r="8" fill="#FF9DBE" opacity=".6" />
      <circle cx="138" cy="120" r="8" fill="#FF9DBE" opacity=".6" />
      <path d="M89 121q11 12 22 0" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <StarShape x={150} y={46} s={2.100} />
      {pose === "learning" && (
        <g>
          <rect x="58" y="146" width="84" height="40" rx="6" fill="#FFC93C" />
          <rect x="62" y="150" width="36" height="32" rx="3" fill="#fff" />
          <rect x="102" y="150" width="36" height="32" rx="3" fill="#fff" />
          <path d="M68 160h24M68 168h18M108 160h24M108 168h18" stroke="#8EC1FA" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {pose === "support" && <path d="M100 186c-22-14-34-24-34-38a17 17 0 0 1 34-4 17 17 0 0 1 34 4c0 14-12 24-34 38Z" fill="#FF9DBE" stroke="#fff" strokeWidth="4" />}
      {pose === "celebrate" && (
        <g>
          <StarShape x={24} y={30} s={1.300} fill="#FF9DBE" />
          <StarShape x={176} y={26} s={1.100} fill="#3d7cf0" />
          <circle cx="40" cy="10" r="4" fill="#FFC93C" />
          <circle cx="164" cy="8" r="4" fill="#DDF5E8" />
        </g>
      )}
      {pose === "future" && (
        <g>
          <rect x="176" y="86" width="5" height="60" rx="2.500" fill="#172B4D" />
          <path d="M181 88h34l-8 12 8 12h-34Z" fill="#FFC93C" />
        </g>
      )}
    </g>
  );
}

type StudentProps = {
  level: Level;
  skin?: string;
  hair?: string;
  hijab?: boolean;
  book?: string;
  x?: number;
  y?: number;
  scale?: number;
};

export function Student({ level, skin = "#E8B48A", hair = "#2B2A33", hijab = false, book, x = 0, y = 0, scale = 1 }: StudentProps) {
  const { bottom, short } = outfit[level];
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="60" cy="199" rx="40" ry="7" fill={ink} opacity=".1" />
      {short ? (
        <>
          <rect x="44" y="138" width="12" height="54" rx="6" fill={skin} />
          <rect x="64" y="138" width="12" height="54" rx="6" fill={skin} />
          <rect x="40" y="122" width="40" height="32" rx="10" fill={bottom} />
        </>
      ) : (
        <>
          <rect x="38" y="122" width="44" height="70" rx="12" fill={bottom} />
          <path d="M60 140v52" stroke="#fff" strokeOpacity=".25" strokeWidth="2" />
        </>
      )}
      <ellipse cx="50" cy="195" rx="13" ry="6" fill="#2B2A33" />
      <ellipse cx="70" cy="195" rx="13" ry="6" fill="#2B2A33" />
      <rect x="32" y="72" width="56" height="62" rx="22" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      <path d="M52 73h16l-8 28Z" fill={bottom} />
      <rect x="21" y="80" width="14" height="52" rx="7" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      <rect x="85" y="80" width="14" height="52" rx="7" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      {book && (
        <g>
          <rect x="38" y="108" width="44" height="30" rx="4" fill={book} />
          <rect x="42" y="112" width="36" height="22" rx="2" fill="#fff" opacity=".85" />
        </g>
      )}
      <circle cx="28" cy="136" r="7" fill={skin} />
      <circle cx="92" cy="136" r="7" fill={skin} />
      <rect x="54" y="60" width="12" height="16" rx="5" fill={skin} />
      {hijab ? (
        <>
          <ellipse cx="60" cy="48" rx="33" ry="36" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
          <path d="M30 66c4 16 16 22 30 22s26-6 30-22c-8 6-18 8-30 8s-22-2-30-8Z" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
          <ellipse cx="60" cy="50" rx="21" ry="23" fill={skin} />
        </>
      ) : (
        <>
          <circle cx="60" cy="44" r="26" fill={skin} />
          <path d="M33 44C32 20 48 12 62 13c16 1 28 12 25 32-5-10-13-15-26-15-12 0-21 5-28 14Z" fill={hair} />
        </>
      )}
      <circle cx="51" cy="50" r="2.800" fill="#2B2A33" />
      <circle cx="69" cy="50" r="2.800" fill="#2B2A33" />
      <circle cx="45" cy="58" r="4" fill="#FF9DBE" opacity=".55" />
      <circle cx="75" cy="58" r="4" fill="#FF9DBE" opacity=".55" />
      <path d="M53 59q7 6 14 0" fill="none" stroke="#2B2A33" strokeWidth="2.200" strokeLinecap="round" />
    </g>
  );
}

function Shell({ label, viewBox, children }: { label: string; viewBox: string; children: React.ReactNode }) {
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: "block" }}>
      {children}
    </svg>
  );
}

export function HeroScene() {
  return (
    <Shell viewBox="0 0 640 560" label="Ilustrasi tiga pelajar SD, SMP, dan SMA bersama Asha, maskot SAVORA, dengan buku dan laptop">
      <circle cx="330" cy="285" r="232" fill="#fff" opacity=".65" />
      <circle cx="520" cy="120" r="74" fill="#FFE5A0" />
      <circle cx="96" cy="400" r="66" fill="#DDF5E8" />
      <circle cx="560" cy="410" r="58" fill="#F1EDFF" />
      <circle cx="120" cy="150" r="40" fill="#FFDCE8" />
      <ellipse cx="320" cy="496" rx="260" ry="26" fill="#BFD9F7" opacity=".7" />
      <Student level="sd" skin="#C98F63" hair="#22222B" book="#FFC93C" x={118} y={322} scale={0.85} />
      <Student level="smp" hijab skin="#E2A97E" x={214} y={292} />
      <Student level="sma" skin="#B97A52" hair="#1F1F26" x={316} y={264} scale={1.12} />
      <Asha pose="welcome" x={440} y={336} scale={0.72} />
      <g transform="translate(26 424)">
        <rect x="0" y="40" width="92" height="12" rx="4" fill="#3d7cf0" />
        <rect x="6" y="28" width="82" height="12" rx="4" fill="#FFC93C" />
        <rect x="2" y="16" width="86" height="12" rx="4" fill="#FF9DBE" />
        <rect x="12" y="-58" width="66" height="44" rx="6" fill="#172B4D" />
        <rect x="17" y="-53" width="56" height="34" rx="3" fill="#EAF4FF" />
        <path d="M24-44h26M24-36h38M24-28h18" stroke="#3d7cf0" strokeWidth="3" strokeLinecap="round" />
        <rect x="2" y="-14" width="86" height="8" rx="4" fill="#9AA9BE" />
      </g>
      <StarShape x={92} y={80} s={2.200} />
      <StarShape x={590} y={250} s={1.800} fill="#8B7CE8" />
      <StarShape x={410} y={70} s={1.600} fill="#FF9DBE" />
      <StarShape x={250} y={230} s={1.200} />
      <circle cx="560" cy="60" r="6" fill="#3d7cf0" />
      <circle cx="40" cy="300" r="5" fill="#8B7CE8" />
    </Shell>
  );
}

function Bubble({ x, y, w, text }: { x: number; y: number; w: number; text?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height="38" rx="14" fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      <path d={`M${x + 16} ${y + 38}l-6 12 16-12Z`} fill="#fff" stroke="#D5E1F0" strokeWidth="1.500" />
      {text ? <path d={`M${x + 14} ${y + 14}h${w - 28}M${x + 14} ${y + 25}h${(w - 28) * 0.6}`} stroke="#9AA9BE" strokeWidth="3" strokeLinecap="round" /> : <><circle cx={x + w / 2 - 12} cy={y + 19} r="3.500" fill="#3d7cf0" /><circle cx={x + w / 2} cy={y + 19} r="3.500" fill="#3d7cf0" /><circle cx={x + w / 2 + 12} cy={y + 19} r="3.500" fill="#3d7cf0" /></>}
    </g>
  );
}

export function JourneySd() {
  return (
    <Shell viewBox="0 0 400 300" label="Ilustrasi pelajar SD membawa buku bersama Asha dan bintang pengalaman">
      <circle cx="210" cy="160" r="120" fill="#fff" opacity=".6" />
      <ellipse cx="200" cy="278" rx="150" ry="14" fill="#F2D88F" opacity=".7" />
      <Student level="sd" skin="#C98F63" hair="#22222B" book="#3d7cf0" x={150} y={78} scale={1.05} />
      <Asha pose="learning" x={288} y={152} scale={0.52} />
      <g transform="translate(46 70)">
        <rect width="74" height="46" rx="14" fill="#fff" stroke="#F2D88F" strokeWidth="2" />
        <StarShape x={22} y={23} s={1.500} />
        <path d="M40 17h22M40 29h14" stroke="#B88A1B" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g transform="translate(40 196)">
        <rect width="46" height="46" rx="12" fill="#FFC93C" />
        <path d="M14 23h18M23 14v18" stroke="#172B4D" strokeWidth="4" strokeLinecap="round" />
      </g>
      <StarShape x={340} y={70} s={1.600} fill="#FF9DBE" />
      <StarShape x={110} y={262} s={1} fill="#3d7cf0" />
    </Shell>
  );
}

export function JourneySmp() {
  return (
    <Shell viewBox="0 0 400 300" label="Ilustrasi dua pelajar SMP berbincang dalam ruang yang aman">
      <circle cx="200" cy="165" r="122" fill="#fff" opacity=".6" />
      <ellipse cx="200" cy="278" rx="150" ry="14" fill="#BFD9F7" opacity=".8" />
      <Student level="smp" hijab skin="#E2A97E" x={108} y={82} scale={1.02} />
      <Student level="smp" skin="#B97A52" hair="#1F1F26" book="#8B7CE8" x={206} y={90} scale={0.98} />
      <Bubble x={56} y={30} w={96} text />
      <Bubble x={236} y={22} w={84} />
      <g transform="translate(300 176)">
        <path d="M0 4C0-6 14-8 18 0 22-8 36-6 36 4c0 12-18 22-18 22S0 16 0 4Z" fill="#FF9DBE" />
      </g>
      <StarShape x={44} y={170} s={1.400} />
      <StarShape x={352} y={96} s={1} fill="#8B7CE8" />
    </Shell>
  );
}

export function JourneySma() {
  return (
    <Shell viewBox="0 0 400 300" label="Ilustrasi pelajar SMA dengan laptop dan jalur menuju masa depan">
      <circle cx="200" cy="165" r="122" fill="#fff" opacity=".6" />
      <ellipse cx="200" cy="278" rx="150" ry="14" fill="#D9D0FA" opacity=".8" />
      <Student level="sma" skin="#B97A52" hair="#1F1F26" x={140} y={74} scale={1.08} />
      <g transform="translate(224 176)">
        <rect x="0" y="0" width="86" height="54" rx="7" fill="#172B4D" />
        <rect x="5" y="5" width="76" height="44" rx="3" fill="#EAF4FF" />
        <path d="M14 36l14-12 12 8 18-18" fill="none" stroke="#3d7cf0" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="-8" y="54" width="102" height="9" rx="4.500" fill="#9AA9BE" />
      </g>
      <g transform="translate(44 64)">
        <path d="M0 52C28 52 24 18 52 18" fill="none" stroke="#8B7CE8" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
        <circle cx="0" cy="52" r="7" fill="#8B7CE8" />
        <StarShape x={58} y={16} s={2} />
      </g>
      <path d="M262 60l36-16 36 16-36 16Z" fill="#172B4D" />
      <path d="M278 70v16c12 8 28 8 40 0V70" fill="#2F4B7A" />
      <StarShape x={64} y={196} s={1.200} fill="#FF9DBE" />
    </Shell>
  );
}

export function MascotCard({ pose, label }: { pose: AshaPose; label: string }) {
  return (
    <Shell viewBox="0 0 200 230" label={label}>
      <Asha pose={pose} />
    </Shell>
  );
}

export function Trophy() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true" focusable="false" style={{ display: "block" }}>
      <ellipse cx="60" cy="110" rx="36" ry="6" fill={ink} opacity=".1" />
      <rect x="40" y="92" width="40" height="14" rx="5" fill="#9AA9BE" />
      <rect x="54" y="72" width="12" height="22" fill="#FFC93C" />
      <path d="M32 14h56v28c0 18-12 30-28 30S32 60 32 42Z" fill="#FFC93C" />
      <path d="M32 24H18c0 18 8 26 20 28M88 24h14c0 18-8 26-20 28" fill="none" stroke="#FFC93C" strokeWidth="6" strokeLinecap="round" />
      <StarShape x={60} y={42} s={2.600} fill="#fff" />
    </svg>
  );
}
