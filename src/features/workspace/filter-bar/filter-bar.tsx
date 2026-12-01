"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { Icon } from "@/shared/ui/icon/icon";
import { SelectField } from "@/shared/ui/select-field/select-field";
import { workspaceMessages } from "../workspace.translations";
import styles from "../workspace.module.css";
import ui from "@/shared/ui/ui.module.css";

const m = workspaceMessages["en-US"];

/**
 * Search + status filter kept in the URL (?q=&status=), so a filtered view can be shared
 * and the server does the filtering. The result count is announced politely.
 */
export function FilterBar({ label, count, statuses, placeholder, statusLabel = m.statusFilter }: {
  label: string; count: number; statuses?: { value: string; label: string }[]; placeholder?: string; statusLabel?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const id = useId();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  const push = (next: Record<string, string>) => {
    const search = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(next)) value ? search.set(key, value) : search.delete(key);
    const qs = search.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  useEffect(() => {
    if (query.trim() === (params.get("q") ?? "")) return;
    const timer = setTimeout(() => push({ q: query.trim() }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const status = params.get("status") ?? "";
  const filtered = Boolean(params.get("q") || status);

  return <search className={styles.filterBar} aria-label={label}>
    <div className={styles.filterSearch}>
      <label htmlFor={`${id}-q`} className={styles.srOnly}>{m.search}</label>
      <Icon name="search" width="18" height="18"/>
      <input id={`${id}-q`} type="search" className={ui.input} value={query} placeholder={placeholder ?? m.search}
        onChange={e => setQuery(e.target.value)}/>
    </div>
    {statuses && <div className={styles.filterStatus}>
      <SelectField id={`${id}-s`} label={statusLabel} hideLabel value={status}
        placeholder={statusLabel === m.statusFilter ? m.allStatuses : `All (${statusLabel.toLowerCase()})`}
        options={statuses} onChange={value => push({ status: value })}/>
    </div>}
    <p className={styles.filterCount} role="status" aria-live="polite" aria-busy={pending || undefined}>{m.results(count)}</p>
    {filtered && <button type="button" className={styles.linkButton} onClick={() => { setQuery(""); push({ q: "", status: "" }); }}>
      {m.clearFilters}
    </button>}
  </search>;
}
