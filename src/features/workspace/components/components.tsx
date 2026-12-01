import Link from "next/link";
import type { ReactNode } from "react";
import type { AssignmentView } from "@/features/assignments/assignment-service";
import type { AssignmentStatus, LessonStatus } from "@/shared/domain/index";
import { Button } from "@/shared/ui/button/button";
import { Icon, type IconName } from "@/shared/ui/icon/icon";
import { WorkspaceSkeleton } from "../skeletons/skeletons";
import { workspaceMessages } from "../workspace.translations";
import styles from "../workspace.module.css";

const m = workspaceMessages["en-US"];
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function PageHeader({ label, title, description, actions }: {
  label: string; title: string; description?: string; actions?: ReactNode;
}) {
  return <header className={styles.hero}>
    <div className={styles.heroText}>
      <p className={styles.kicker}>{label}</p><h1>{title}</h1>{description && <p>{description}</p>}
    </div>
    {actions && <div className={styles.heroActions}>{actions}</div>}
  </header>;
}

/** The shared surface every card-like block sits on. */
export function Card({ children, as: Tag = "section", className = "", ...rest }: {
  children: ReactNode; as?: "section" | "article" | "div" | "li"; className?: string; "aria-labelledby"?: string;
}) {
  return <Tag className={`${styles.panel} ${className}`} {...rest}>{children}</Tag>;
}

export function DashboardSummary({ metrics }: { metrics: { label: string; value: string | number; icon?: IconName; tone?: "lavender" | "peach" | "mint" }[] }) {
  return <dl className={styles.summary}>{metrics.map(({ label, value, icon, tone }) =>
    <div key={label} data-tone={tone}><dt>{icon && <span className={styles.metricIcon}><Icon name={icon}/></span>}{label}</dt><dd>{value}</dd></div>)}</dl>;
}

type BadgeStatus = AssignmentStatus | LessonStatus;
const badgeShape: Record<BadgeStatus, IconName> = {
  "not-started": "circle", "in-progress": "half", submitted: "clock", reviewed: "check", overdue: "alert",
  draft: "edit", published: "check",
};
const badgeLabel: Record<BadgeStatus, string> = { ...m.status, draft: m.draft, published: m.published };

/** Status told by text and by icon shape, so it never depends on colour alone. */
export function StatusBadge({ status }: { status: BadgeStatus }) {
  return <span className={styles.badge} data-tone={status}>
    <Icon name={badgeShape[status]} width="14" height="14"/>{badgeLabel[status]}
  </span>;
}

type AsyncStateProps = {
  status: "loading" | "empty" | "error" | "success";
  children?: ReactNode;
  empty?: ReactNode;
  /** Suggested next step shown under the empty message. */
  emptyAction?: ReactNode;
  error?: string;
  onRetry?: () => void;
};

/** One place that resolves loading, empty, failure (with recovery) and success. */
export function AsyncState({ status, children, empty, emptyAction, error, onRetry }: AsyncStateProps) {
  if (status === "loading") return <WorkspaceSkeleton summary={false} lists={1}/>;
  if (status === "error") return <div className={styles.stateBox} role="alert">
    <Icon name="alert"/><p>{error ?? m.failure}</p>
    {onRetry && <Button size="inline" variant="secondary" onClick={onRetry}>{m.retry}</Button>}
  </div>;
  if (status === "empty") return <div className={styles.stateBox}>
    <p className={styles.empty}>{empty}</p>{emptyAction}
  </div>;
  return <>{children}</>;
}

/**
 * Domain-agnostic list. It knows nothing about assignments, lessons or students:
 * callers pass the items, a key and a renderer.
 */
export function ResourceList<T>({ title, items, render, getKey, empty, emptyAction, all, layout = "rows", headingLevel = 2 }: {
  title: string; items: T[]; render: (item: T) => ReactNode; getKey: (item: T) => string;
  empty: ReactNode; emptyAction?: ReactNode; all?: string; layout?: "rows" | "grid"; headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return <Card>
    <div className={styles.panelHeading}><Heading>{title}</Heading>
      {all && <Link href={all} aria-label={`${m.viewAll}: ${title}`}>{m.viewAll} <span aria-hidden="true">→</span></Link>}
    </div>
    <AsyncState status={items.length === 0 ? "empty" : "success"} empty={empty} emptyAction={emptyAction}>
      <ul className={layout === "grid" ? styles.grid : styles.list}>
        {items.map(item => <li key={getKey(item)}>{render(item)}</li>)}
      </ul>
    </AsyncState>
  </Card>;
}

/** A plain row: title, detail, optional badge. Links when given an href. */
export function ResourceRow({ href, title, detail, badge }: { href?: string; title: string; detail?: ReactNode; badge?: ReactNode }) {
  const body = <>
    <div className={styles.rowText}><strong>{title}</strong>{detail && <small>{detail}</small>}</div>
    {badge}{href && <Icon name="arrow" width="17" height="17"/>}
  </>;
  return href ? <Link href={href} className={styles.row}>{body}</Link> : <div className={styles.row}>{body}</div>;
}

/** Where opening an assignment leads: the lesson while it is open, the results once handed in. */
export function assignmentHref(item: AssignmentView, role: "student" | "teacher") {
  const done = item.status === "submitted" || item.status === "reviewed";
  if (done && item.submissionId) return `/results/${item.submissionId}`;
  if (role === "student") return `/assignments/${item.id}`;
  return item.submissionId ? `/results/${item.submissionId}` : undefined;
}

export function dueLabel(dueAt: string | null) {
  return dueAt ? `${m.due} ${date.format(new Date(dueAt))}` : m.noDue;
}

export function AssignmentCard({ item, role, showStudent = false }: { item: AssignmentView; role: "student" | "teacher"; showStudent?: boolean }) {
  const href = assignmentHref(item, role);
  const attempt = item.attemptCount > 0 ? m.attempt(item.attemptCount) : m.noAttempt;
  const meta = [showStudent ? item.student.name : item.lesson.level, dueLabel(item.dueAt), attempt].join(" · ");
  return <ResourceRow href={href} title={item.lesson.title} detail={meta} badge={<StatusBadge status={item.status}/>}/>;
}

export type PendingItem = { key: string; href?: string; title: string; detail: string; status: AssignmentStatus; dueAt: string | null };

/** Role-agnostic queue, always ordered by due date (undated work last). */
export function PendingWorkList({ title, items, empty, emptyAction, all }: {
  title: string; items: PendingItem[]; empty: string; emptyAction?: ReactNode; all?: string;
}) {
  const sorted = [...items].sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"));
  return <ResourceList title={title} items={sorted} getKey={i => i.key} empty={empty} emptyAction={emptyAction} all={all}
    render={i => <ResourceRow href={i.href} title={i.title} detail={`${i.detail} · ${dueLabel(i.dueAt)}`} badge={<StatusBadge status={i.status}/>}/>}/>;
}

export function toPending(item: AssignmentView, role: "student" | "teacher"): PendingItem {
  return { key: item.id, href: assignmentHref(item, role), title: item.lesson.title,
    detail: role === "teacher" ? item.student.name : item.lesson.level, status: item.status, dueAt: item.dueAt };
}
