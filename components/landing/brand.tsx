import Link from "next/link";
import styles from "./landing.module.css";

// Original mark: rounded shield, a protected figure, and a small yellow star.
export function Mark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M24 3c6 4 13 5.5 17 6v15c0 10-7.5 16.5-17 21C14.5 40.500 7 34 7 24V9c4-.5 11-2 17-6Z" fill="#3d7cf0" stroke="#3d7cf0" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 7c4.5 2.8 9.5 4 13 4.5V24c0 7.600-5.600 12.800-13 16.700C16.600 36.800 11 31.600 11 24V11.500C14.500 11 19.500 9.800 24 7Z" fill="#7DB4F5" />
      <circle cx="24" cy="20.500" r="4.200" fill="#fff" />
      <path d="M15.500 25.500c.4 4.600 3.900 7.600 8.500 9.800 4.600-2.200 8.100-5.200 8.500-9.800" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path transform="translate(38 9.500)" d="M0-5.800 1.400-1.900 5.600-1.800 2.300.7 3.500 4.700 0 2.400-3.500 4.700-2.300.7-5.600-1.800-1.400-1.900Z" fill="#FFC93C" stroke="#FFC93C" strokeWidth="1.200" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/beranda" className={`${styles.logo} ${light ? styles.logoLight : ""}`} aria-label="SAVORA, beranda">
      <Mark size={40} />
      <span className={styles.wordmark}>savora</span>
    </Link>
  );
}

export function Star({ className, size = 20, color = "#FFC93C" }: { className?: string; size?: number; color?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="-8 -8 16 16" aria-hidden="true" focusable="false">
      <path d="M0-6.500 1.600-2.200 6.200-2 2.600.8 3.800 5.200 0 2.700-3.800 5.200-2.600.8-6.200-2-1.600-2.200Z" fill={color} stroke={color} strokeWidth="1.400" strokeLinejoin="round" />
    </svg>
  );
}
