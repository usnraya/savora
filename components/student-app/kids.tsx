// Glossy sticker icons for SAVORA Play tiles and lists. Characters come only from the home hero art (hero-kid.tsx).
export type StickerName = 'book' | 'game' | 'trophy' | 'hearts' | 'ring' | 'target' | 'calc' | 'abc' | 'leaf' | 'globe' | 'flag' | 'shield' | 'gift' | 'medal' | 'lock' | 'star' | 'alert' | 'users';

export function Sticker({ name, size = 56 }: { name: StickerName; size?: number }) {
  const shine = <ellipse cx="22" cy="14" rx="9" ry="4" fill="#fff" opacity=".55" transform="rotate(-24 22 14)" />;
  const body = (() => {
    switch (name) {
      case 'book':
        return <><path d="M6 16c10-4 20-2 26 4v34c-6-6-16-8-26-4Z" fill="#3d7cf0" /><path d="M58 16c-10-4-20-2-26 4v34c6-6 16-8 26-4Z" fill="#7DB4F5" /><path d="M12 24c6-1 12 0 16 3M12 32c6-1 12 0 16 3M52 24c-6-1-12 0-16 3M52 32c-6-1-12 0-16 3" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" /></>;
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
        return <><circle cx="32" cy="32" r="26" fill="#3d7cf0" /><path d="M16 22c6-2 10 2 12 8s-2 8-6 10-8-2-8-8Zm22-10c6 0 12 4 10 10s-8 6-10 2-2-8 0-12Zm-2 26c6-2 12 2 10 8-4 4-10 2-12-2Z" fill="#6BCB77" /><circle cx="32" cy="32" r="26" fill="none" stroke="#fff" strokeWidth="3" opacity=".5" /></>;
      case 'flag':
        return <><rect x="10" y="6" width="6" height="52" rx="3" fill="#9AA9BE" /><path d="M16 10h38l-8 14 8 14H16Z" fill="#E5484D" /><path d="M32 16l2.500 5 5.500.8-4 4 1 5.500-5-2.600-5 2.600 1-5.500-4-4 5.500-.8Z" fill="#fff" /></>;
      case 'shield':
        return <><path d="M32 4c8 6 16 7 22 8v20c0 14-10 22-22 28C20 54 10 46 10 32V12c6-1 14-2 22-8Z" fill="#3d7cf0" /><path d="M32 10c6 4 12 6 16 7v15c0 10-7 16-16 21-9-5-16-11-16-21V17c4-1 10-3 16-7Z" fill="#7DB4F5" /><path d="M22 32l8 8 14-16" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></>;
      case 'gift':
        return <><rect x="8" y="26" width="48" height="30" rx="6" fill="#FF6B8B" /><rect x="6" y="18" width="52" height="12" rx="5" fill="#FF8FAE" /><rect x="28" y="18" width="8" height="38" fill="#FFD93D" /><path d="M32 18c-8-12-20-8-14-2s14 2 14 2Zm0 0c8-12 20-8 14-2s-14 2-14 2Z" fill="#FFD93D" /></>;
      case 'medal':
        return <><path d="M18 4h10l4 16-8 4Zm28 0H36l-4 16 8 4Z" fill="#3d7cf0" /><circle cx="32" cy="40" r="19" fill="#FFC93C" /><circle cx="32" cy="40" r="13" fill="#FFD93D" stroke="#F5A623" strokeWidth="2" /><path d="M32 31l3 6 6.500 1-4.700 4.500 1.100 6.500-5.900-3-5.900 3 1.100-6.500-4.700-4.500 6.500-1Z" fill="#fff" /></>;
      case 'lock':
        return <><path d="M20 28v-6a12 12 0 0 1 24 0v6" fill="none" stroke="#9AA9BE" strokeWidth="6" strokeLinecap="round" /><rect x="12" y="28" width="40" height="30" rx="8" fill="#B8C4D4" /><circle cx="32" cy="42" r="4.500" fill="#fff" /></>;
      case 'star':
        return <path d="M32 4l8 18 20 2-15 13 5 19-18-10-18 10 5-19L4 24l20-2Z" fill="#FFC93C" stroke="#F5A623" strokeWidth="2.500" strokeLinejoin="round" />;
      case 'alert':
        return <><path d="M32 4c8 6 16 7 22 8v20c0 14-10 22-22 28C20 54 10 46 10 32V12c6-1 14-2 22-8Z" fill="#FF6B8B" /><rect x="29" y="17" width="6" height="22" rx="3" fill="#fff" /><circle cx="32" cy="47" r="4" fill="#fff" /></>;
      case 'users':
        return <><circle cx="22" cy="22" r="11" fill="#F0B48C" /><path d="M4 56c0-14 8-20 18-20s18 6 18 20Z" fill="#6BCB77" /><circle cx="44" cy="26" r="9" fill="#C98F63" /><path d="M30 56c0-12 6-17 14-17s14 5 14 17Z" fill="#3d7cf0" /></>;
    }
  })();
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" style={{ display: 'block', filter: 'drop-shadow(0 4px 0 rgb(23 43 77 / .12))' }}>
      {body}
      {['book', 'game', 'trophy', 'calc', 'abc', 'target', 'gift', 'shield'].includes(name) && shine}
    </svg>
  );
}

