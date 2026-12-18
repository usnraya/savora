import Image from 'next/image';
import type { QuizId } from '@/lib/learning/content';
import type { SdLesson } from '@/lib/learning/sd-lessons';
import { Sticker } from './kids';

// Illustrated icon per lesson: subject images (public/sd-mapel) and the SD icon set (public/sd-icon).
// Lessons without a matching illustration keep their drawn sticker. Decorative: the label sits next to it.
const images: Partial<Record<QuizId, string>> = {
  matematika: '/sd-mapel/matematika.webp', berhitung: '/sd-mapel/matematika.webp', perkalian: '/sd-mapel/matematika.webp',
  'nilai-tempat': '/sd-mapel/matematika.webp', pembagian: '/sd-mapel/matematika.webp', 'bangun-ruang': '/sd-mapel/matematika.webp',
  'bahasa-indonesia': '/sd-mapel/bahasa-indonesia.webp', membaca: '/sd-mapel/bahasa-indonesia.webp', cerita: '/sd-mapel/bahasa-indonesia.webp',
  kalimat: '/sd-mapel/bahasa-indonesia.webp', sinonim: '/sd-mapel/bahasa-indonesia.webp', 'fakta-opini': '/sd-mapel/bahasa-indonesia.webp',
  ipa: '/sd-mapel/ipa.webp', 'wujud-benda': '/sd-mapel/ipa.webp', 'panca-indra': '/sd-mapel/ipa.webp', gaya: '/sd-mapel/ipa.webp', 'tata-surya': '/sd-mapel/ipa.webp',
  ips: '/sd-mapel/ips.webp', keragaman: '/sd-mapel/ips.webp',
  ppkn: '/sd-mapel/ppkn.webp', aturan: '/sd-mapel/ppkn.webp',
  pertemanan: '/sd-icon/berteman.webp', berbagi: '/sd-icon/berteman.webp',
};

export function LessonIcon({ lesson, size = 48 }: { lesson: Pick<SdLesson, 'id' | 'sticker'>; size?: number }) {
  const src = images[lesson.id];
  if (!src) return <Sticker name={lesson.sticker} size={size} />;
  // Subject images are wide scenes with empty space around them, so they are zoomed in to fill the bubble.
  const zoom = src.startsWith('/sd-mapel/') ? 1.5 : 1;
  return (
    <span aria-hidden="true" style={{ position: 'relative', display: 'block', width: size, height: size, overflow: 'hidden' }}>
      <Image src={src} alt="" width={Math.round(size * zoom)} height={Math.round(size * zoom)}
        style={{ position: 'absolute', left: `${(1 - zoom) * 50}%`, top: `${(1 - zoom) * 50}%`, width: `${zoom * 100}%`, height: `${zoom * 100}%`, maxWidth: 'none', objectFit: 'contain' }} />
    </span>
  );
}
