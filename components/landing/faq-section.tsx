import { ChevronDown } from "lucide-react";
import { faqs } from "@/lib/landing/content";
import styles from "./landing.module.css";

// Native <details> keeps the accordion keyboard- and screen-reader-accessible without client JavaScript.
export function FaqSection() {
  return (
    <section id="faq" className={`${styles.wrap} ${styles.section}`} aria-labelledby="judul-faq">
      <div className={styles.faqGrid}>
        <div>
          <p className={styles.label}>MASIH INGIN TAHU?</p>
          <h2 id="judul-faq" className={styles.h2}>Kalau masih ada yang ingin kamu tahu.</h2>
          <p className={styles.lede}>Jawaban jujur tentang apa yang sudah ada dan apa yang masih direncanakan.</p>
        </div>
        <div className={styles.faqList}>
          {faqs.map((item) => (
            <details key={item.q} name="faq" className={styles.faqItem}>
              <summary><span>{item.q}</span><ChevronDown size={20} aria-hidden="true" /></summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
