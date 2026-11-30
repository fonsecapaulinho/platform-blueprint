"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOutUser } from "@/features/auth/actions";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import type { Role } from "@/shared/domain";
import { Brand } from "@/shared/brand/brand";
import { Icon } from "@/shared/ui/icon";
import { useLocale } from "./locale-provider";
import styles from "./app-shell.module.css";

function Sidebar({ role }: { role: Role }) {
  const { locale } = useLocale();
  const m = workspaceMessages[locale];
  const path = usePathname();
  const links = [
    { href: "/dashboard", label: m.home, icon: "home" },
    ...(role === "teacher" ? [
      { href: "/library", label: m.library, icon: "book" },
      { href: "/students", label: m.students, icon: "people" },
    ] as const : [{ href: "/assignments", label: m.assignments, icon: "book" }] as const),
  ] as const;
  return <nav className={styles.nav} aria-label={m.nav}>
    {links.map(({ href, label, icon }) => <Link key={href} href={href}
      aria-current={path === href ? "page" : path.startsWith(`${href}/`) ? "location" : undefined}>
      <Icon name={icon}/>{label}
    </Link>)}
  </nav>;
}

function Topbar({ role, name }: { role: Role; name: string }) {
  const { locale } = useLocale();
  const m = workspaceMessages[locale];
  return <header className={styles.topbar}>
      <Link href="/dashboard" className={styles.brand}><Brand/></Link>
      <span className={styles.role}>{m[role]}</span>
      <span className={styles.account}>{name}</span>
      <form action={signOutUser}><button type="submit">{m.signOut}</button></form>
    </header>;
}

export function AppShell({ role, name, children }: { role: Role; name: string; children: ReactNode }) {
  return <div className={styles.shell}>
    <Topbar role={role} name={name}/>
    <Sidebar role={role}/>
    <main id="main-content" tabIndex={-1} className={styles.main}>{children}</main>
  </div>;
}
