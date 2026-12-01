import { workspaceMessages } from "../workspace.translations";
import styles from "../workspace.module.css";

function Bone({ width, size = "text" }: { width: string; size?: "text" | "title" | "value" | "badge" }) {
  return <span className={styles.bone} data-size={size} style={{ width }}/>;
}

function ListSkeleton() {
  return <div className={styles.panel}>
    <div className={styles.panelHeading}><Bone size="title" width="9rem"/></div>
    <ul className={styles.list}>
      {["70%", "55%", "62%"].map(width => <li key={width} className={styles.row}>
        <div className={styles.rowText}><Bone width={width}/><Bone width="9rem"/></div>
        <Bone size="badge" width="5.5rem"/>
      </li>)}
    </ul>
  </div>;
}

/** Mirrors PageHeader, DashboardSummary and ResourceList so the real content lands without layout shift. */
export function WorkspaceSkeleton({ summary = true, lists = 2 }: { summary?: boolean; lists?: number }) {
  return <div role="status" aria-busy="true" className={styles.skeleton}>
    <span className={styles.srOnly}>{workspaceMessages["en-US"].loading}</span>
    <div aria-hidden="true">
      <div className={`${styles.hero} ${styles.heroSkeleton}`}>
        <Bone width="8rem"/><Bone size="title" width="min(28rem, 85%)"/><Bone width="min(22rem, 70%)"/>
      </div>
      {summary && <div className={styles.summary}>
        {[0, 1, 2].map(i => <div key={i}><Bone width="6rem"/><Bone size="value" width="2.5rem"/></div>)}
      </div>}
      {Array.from({ length: lists }, (_, i) => <ListSkeleton key={i}/>)}
    </div>
  </div>;
}
