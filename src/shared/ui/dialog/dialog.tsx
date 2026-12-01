"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "../button/button";
import { Icon, type IconName } from "../icon/icon";
import styles from "./dialog.module.css";

/**
 * Native modal <dialog>: focus is trapped by the browser, Esc closes it,
 * and focus returns to the button that opened it.
 */
export function Dialog({ label, icon, variant = "secondary", title, description, children, defaultOpen = false, size = "default" }: {
  label: string; icon?: IconName; variant?: "primary" | "secondary";
  title: string; description?: string; children: (close: () => void) => ReactNode; defaultOpen?: boolean;
  size?: "default" | "large";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const backdropPressed = useRef(false);
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>("form :is(input:not([type=hidden]), select, textarea, button[aria-haspopup=listbox]):not(:disabled)")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => setOpen(false);
  return <>
    <Button ref={opener} variant={variant} size="inline" onClick={() => setOpen(true)} aria-haspopup="dialog">
      {icon && <Icon name={icon}/>}{label}
    </Button>
    <dialog ref={ref} className={`${styles.dialog} ${size === "large" ? styles.large : ""}`} aria-labelledby={`${id}-t`} aria-describedby={description ? `${id}-d` : undefined}
      onClose={() => { setOpen(false); opener.current?.focus(); }}
      onPointerDown={e => { backdropPressed.current = e.target === ref.current; }}
      onClick={e => { if (backdropPressed.current && e.target === ref.current) close(); backdropPressed.current = false; }}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h2 id={`${id}-t`}>{title}</h2>
          <button type="button" className={styles.close} onClick={close} aria-label="Close dialog"><Icon name="close"/></button>
        </header>
        {description && <p id={`${id}-d`} className={styles.description}>{description}</p>}
        {open && children(close)}
      </div>
    </dialog>
  </>;
}
