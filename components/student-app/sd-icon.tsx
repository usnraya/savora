import Image from 'next/image';

export type SdIconName = 'akademik' | 'bantuan' | 'belajar' | 'bermain' | 'berteman' | 'hadiah' | 'lanjut-belajar' | 'level' | 'misi' | 'prestasi';

// Illustrated SD icons (public/sd-icon). Decorative: the visible label next to it names the action.
export function SdIcon({ name, size = 72, className }: { name: SdIconName; size?: number; className?: string }) {
  return <Image src={`/sd-icon/${name}.webp`} alt="" width={size} height={size} className={className} aria-hidden="true" />;
}
