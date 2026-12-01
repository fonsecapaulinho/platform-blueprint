import type { ButtonHTMLAttributes, Ref } from "react";
import styles from "../ui.module.css";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref?: Ref<HTMLButtonElement>;
  pending?: boolean; variant?: "primary" | "secondary" | "danger" | "ghost";
  /** "inline" sizes to content for toolbars and card actions; default fills the row. */
  size?: "block" | "inline";
};
export function Button({ children, pending = false, variant = "primary", size = "block", className = "", disabled, type = "button", ...props }: Props) {
  return <button {...props} type={type} className={`${styles.button} ${styles[variant]} ${size === "inline" ? styles.inline : ""} ${className}`} disabled={disabled || pending} aria-busy={pending || undefined}>{children}</button>;
}

/** Link styled as a Button, for navigation actions. */
export function buttonClass(variant: NonNullable<Props["variant"]> = "primary", size: NonNullable<Props["size"]> = "inline") {
  return `${styles.button} ${styles[variant]} ${size === "inline" ? styles.inline : ""}`;
}
