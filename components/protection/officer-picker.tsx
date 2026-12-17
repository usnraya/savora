import styles from "./protection.module.css";

export type OfficerOption = { officer_id: string; label: string; is_current: boolean };

// Options come from a database function that already applied role, affiliation and conflict rules.
export function OfficerPicker({ id, options, current }: { id: string; options: OfficerOption[] | null; current?: boolean }) {
  if (options === null) return <p className={styles.hint}>Daftar petugas tidak dapat dimuat.</p>;
  if (options.length === 0) return <p className={styles.hint}>Belum ada petugas yang memenuhi syarat untuk kasus ini.</p>;
  const selected = options.find((option) => option.is_current)?.officer_id ?? "";
  return (
    <>
      <label htmlFor={`pt-${id}`}>{current ? "Ganti petugas" : "Petugas"}</label>
      <select id={`pt-${id}`} name="officer" className={styles.select} required defaultValue={selected}>
        <option value="" disabled>Pilih petugas</option>
        {options.map((option) => <option key={option.officer_id} value={option.officer_id}>{option.label}{option.is_current ? " (saat ini)" : ""}</option>)}
      </select>
    </>
  );
}
