import styles from './teen.module.css';

// Text with **bold** parts.
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</>;
}

// A formula with the variable and the equals sign highlighted. Screen readers get the plain text.
export function Formula({ value, className }: { value: string; className?: string }) {
  const tokens = value.split(/(\s+)/).filter((t) => t.trim()).flatMap((t) => t.split(/(x)/).filter(Boolean));
  return (
    <span className={`${styles.formula} ${className ?? ''}`}>
      <span className={styles.sr}>{value}</span>
      <span aria-hidden="true">
        {tokens.map((t, i) => <span key={i} className={t === 'x' ? styles.fVar : t === '=' ? styles.fEq : undefined}>{t}</span>)}
      </span>
    </span>
  );
}
