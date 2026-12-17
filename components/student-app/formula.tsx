import styles from './teen.module.css';

// Text with **bold** parts.
export function Rich({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/).map((part, i) => part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</>;
}

// A formula with the variable x and the equals sign highlighted. Each word stays together and long
// formulas may wrap between words. Screen readers get the plain text.
export function Formula({ value, className }: { value: string; className?: string }) {
  const words = value.split(/\s+/).filter(Boolean);
  return (
    <span className={`${styles.formula} ${className ?? ''}`}>
      <span className={styles.sr}>{value}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <span key={i} className={word === '=' ? styles.fEq : undefined}>
            {word === '=' ? word : word.split(/(x)/).filter(Boolean).map((t, j) => <span key={j} className={t === 'x' ? styles.fVar : undefined}>{t}</span>)}
          </span>
        ))}
      </span>
    </span>
  );
}
