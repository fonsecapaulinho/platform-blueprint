"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { signOutUser } from "@/features/auth/actions";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import type { Role } from "@/shared/domain/index";
import { Brand } from "@/shared/brand/brand";
import { Icon } from "@/shared/ui/icon/icon";
import { useLocale } from "../locale-provider/locale-provider";
import styles from "./app-shell.module.css";

const MOBILE = "(max-width: 48rem)";
const DRAWER_ID = "workspace-menu";

function SignOut({ label }: { label: string }) {
  return <form action={signOutUser}><button type="submit" className={styles.pill}>{label}</button></form>;
}

function Sidebar({ role, name, open, onClose }: { role: Role; name: string; open: boolean; onClose: () => void }) {
  const { locale } = useLocale();
  const m = workspaceMessages[locale];
  const path = usePathname();
  const closeButton = useRef<HTMLButtonElement>(null);
  const links = [
    { href: "/dashboard", label: m.home, icon: "home" },
    ...(role === "teacher" ? [
      { href: "/library", label: m.library, icon: "book" },
      { href: "/students", label: m.students, icon: "people" },
    ] as const : [{ href: "/assignments", label: m.assignments, icon: "book" }] as const),
  ] as const;

  useEffect(() => { if (open) closeButton.current?.focus(); }, [open]);

  return <>
    <div id={DRAWER_ID} className={styles.drawer} data-open={open}
      role={open ? "dialog" : undefined} aria-modal={open || undefined} aria-label={open ? m.menu : undefined}>
      <div className={styles.drawerHeader}>
        <span className={styles.drawerRole}>{m[role]}</span>
        <button ref={closeButton} type="button" className={styles.iconButton} onClick={onClose} aria-label={m.closeMenu}>
          <Icon name="close"/>
        </button>
      </div>
      <nav className={styles.nav} aria-label={m.nav}>
        {links.map(({ href, label, icon }) => <Link key={href} href={href} onClick={onClose}
          aria-current={path === href ? "page" : path.startsWith(`${href}/`) ? "location" : undefined}>
          <Icon name={icon}/>{label}
        </Link>)}
      </nav>
      <div className={styles.drawerFooter}>
        <span>{name}</span>
        <SignOut label={m.signOut}/>
      </div>
    </div>
    <div className={styles.backdrop} data-open={open} onClick={onClose} aria-hidden="true"/>
  </>;
}

function Topbar({ role, name, open, onOpen, toggle }: {
  role: Role; name: string; open: boolean; onOpen: () => void; toggle: Ref<HTMLButtonElement>;
}) {
  const { locale } = useLocale();
  const m = workspaceMessages[locale];
  return <header className={styles.topbar} inert={open}>
    <button ref={toggle} type="button" className={`${styles.iconButton} ${styles.menuButton}`} onClick={onOpen}
      aria-label={m.openMenu} aria-expanded={open} aria-controls={DRAWER_ID}>
      <Icon name="menu"/>
    </button>
    <Link href="/dashboard" className={styles.brand}><Brand/></Link>
    <span className={styles.role}>{m[role]}</span>
    <span className={styles.account}>
      <span className={styles.avatar} aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("")}</span>
      {name}
    </span>
    <div className={styles.topbarSignOut}><SignOut label={m.signOut}/></div>
  </header>;
}

export function AppShell({ role, name, children }: { role: Role; name: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) toggle.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const media = window.matchMedia(MOBILE);
    const close = () => setOpen(false);
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    const onResize = () => { if (!media.matches) close(); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onResize);
    };
  }, [open]);

  return <div className={styles.shell}>
    <Topbar role={role} name={name} open={open} onOpen={() => setOpen(true)} toggle={toggle}/>
    <Sidebar role={role} name={name} open={open} onClose={() => setOpen(false)}/>
    <main id="main-content" tabIndex={-1} className={styles.main} inert={open}>{children}</main>
  </div>;
}
