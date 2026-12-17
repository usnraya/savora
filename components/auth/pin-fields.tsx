import styles from './auth.module.css';

// Two 6-digit PIN inputs, numeric keypad on phones. Entered privately by the child.
export function PinFields({ label = 'Buat PIN 6 angka' }: { label?: string }) {
  const common = {
    className: `${styles.input} ${styles.pinInput}`, type: 'password', inputMode: 'numeric' as const,
    pattern: '[0-9]{6}', minLength: 6, maxLength: 6, required: true, autoComplete: 'new-password',
  };
  return (
    <>
      <div className={styles.field}>
        <label htmlFor="pin">{label}</label>
        <input id="pin" name="pin" aria-describedby="pin-hint" {...common} />
        <p id="pin-hint" className={styles.hint}>Jangan pakai 111111 atau 123456. PIN ini rahasia, jangan kasih tahu teman.</p>
      </div>
      <div className={styles.field}>
        <label htmlFor="pin2">Ketik ulang PIN</label>
        <input id="pin2" name="pin2" {...common} />
      </div>
    </>
  );
}

export function CompanionCheck({ text }: { text: string }) {
  return (
    <label className={styles.check}>
      <input type="checkbox" name="pendamping" value="ya" required />
      <span>{text}</span>
    </label>
  );
}
