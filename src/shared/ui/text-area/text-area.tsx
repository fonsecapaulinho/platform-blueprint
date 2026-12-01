import type { TextareaHTMLAttributes } from "react";
import styles from "../ui.module.css";

export type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string; label: string; error?: string; hint?: React.ReactNode;
};

/** Multi-line sibling of TextField: same label, hint and error wiring. */
export function TextArea({ id, label, error, hint, className = "", "aria-describedby": describedBy, ...props }: TextAreaProps) {
  const description = [hint && `${id}-hint`, error && `${id}-error`, describedBy].filter(Boolean).join(" ") || undefined;
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>
    <textarea rows={5} {...props} id={id} className={`${styles.input} ${styles.textarea} ${className}`}
      aria-invalid={error ? true : undefined} aria-describedby={description}/>
    {hint && <div id={`${id}-hint`} className={styles.hint}>{hint}</div>}
    {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
  </div>;
}
