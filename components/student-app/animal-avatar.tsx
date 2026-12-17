import Image from 'next/image';

export const animalAvatars = ['rubah', 'burung', 'kucing', 'panda', 'penyu', 'rusa', 'koala', 'paus'] as const;
export type Avatar = (typeof animalAvatars)[number];

// Animal pictures from public/rank. The source images are square with a round badge in the middle,
// so the picture is enlarged and clipped to a circle to show just the badge. Decorative: the name is
// always written next to it.
export function AnimalAvatar({ avatar, size = 40 }: { avatar: Avatar; size?: number }) {
  const a = (animalAvatars as readonly string[]).includes(avatar) ? avatar : 'rubah';
  return (
    <span data-avatar="" aria-hidden="true" style={{ position: 'relative', display: 'inline-block', flex: 'none', width: size, height: size, borderRadius: '50%', overflow: 'hidden', verticalAlign: 'middle' }}>
      <Image src={`/rank/${a}.webp`} alt="" width={Math.round(size * 1.6)} height={Math.round(size * 1.6)}
        style={{ position: 'absolute', left: '-30%', top: '-30%', width: '160%', height: '160%', maxWidth: 'none' }} />
    </span>
  );
}

export const avatarNames: Record<Avatar, string> = { rubah: 'Rubah', burung: 'Burung', kucing: 'Kucing', panda: 'Panda', penyu: 'Penyu', rusa: 'Rusa', koala: 'Koala', paus: 'Paus' };
