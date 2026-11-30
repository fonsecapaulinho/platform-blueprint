import Link from "next/link";
import type { AssignmentView } from "@/features/assignments/assignment-service";
import { Icon } from "@/shared/ui/icon";
import { workspaceMessages } from "./workspace.translations";
import styles from "./workspace.module.css";

const m = workspaceMessages["en-US"];
const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

export function PageHeader({ label, title, description }: { label: string; title: string; description?: string }) {
  return <header className={styles.hero}>
    <p className={styles.kicker}>{label}</p><h1>{title}</h1>{description && <p>{description}</p>}
  </header>;
}

export function DashboardSummary({ metrics }: { metrics: { label: string; value: string | number }[] }) {
  return <dl className={styles.summary}>{metrics.map(({ label, value }) =>
    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

type Resource = { href: string; title: string; detail: string; badge?: string; tone?: AssignmentView["status"] };

export function assignmentResource(item: AssignmentView): Resource {
  return { href: `/assignments/${item.id}`, title: item.lesson.title,
    detail: `${item.lesson.level} · ${m.assigned} ${date.format(new Date(item.assignedAt))}`,
    badge: m.status[item.status], tone: item.status };
}

export function ResourceList({ title, items, empty, all }: {
  title: string; items: Resource[]; empty: string; all?: string;
}) {
  return <section className={styles.panel}>
    <div className={styles.panelHeading}><h2>{title}</h2>
      {all && <Link href={all} aria-label={`${m.viewAll}: ${title}`}>{m.viewAll} <span aria-hidden="true">→</span></Link>}
    </div>
    {items.length === 0 ? <p className={styles.empty}>{empty}</p> :
      <ul className={styles.list}>{items.map(item => <li key={item.href}>
        <Link href={item.href} className={styles.row}>
          <div className={styles.rowText}><strong>{item.title}</strong><small>{item.detail}</small></div>
          {item.badge && <span className={styles.badge} data-tone={item.tone}>{item.badge}</span>}
          <Icon name="arrow" width="17" height="17"/>
        </Link>
      </li>)}</ul>}
  </section>;
}
