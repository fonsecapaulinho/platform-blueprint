import type { Lesson } from "@/shared/domain/index";
import { Icon, type IconName } from "@/shared/ui/icon/icon";
import { Card } from "@/features/workspace/components/components";
import styles from "@/features/workspace/workspace.module.css";

const kindIcon: Record<Lesson["materials"][number]["kind"], IconName> = { pdf: "file", link: "link", video: "video", audio: "audio" };
const kindLabel: Record<Lesson["materials"][number]["kind"], string> = { pdf: "PDF", link: "Link", video: "Video", audio: "Audio" };

/** Study materials; external links open in a new tab and say so. */
export function MaterialList({ materials }: { materials: Lesson["materials"] }) {
  if (materials.length === 0) return <p className={styles.empty}>This lesson has no extra materials.</p>;
  return <ul className={styles.list}>{materials.map(item => <li key={item.id}>
    <a className={styles.row} href={item.url} target="_blank" rel="noopener noreferrer">
      <Icon name={kindIcon[item.kind]}/>
      <span className={styles.rowText}><strong>{item.title}</strong>
        <small>{kindLabel[item.kind]}{item.description ? ` · ${item.description}` : ""}</small></span>
      <span className={styles.srOnly}>(opens in a new tab)</span>
    </a>
  </li>)}</ul>;
}

export function LessonContent({ lesson }: { lesson: Pick<Lesson, "summary" | "materials" | "activities"> }) {
  return <Card aria-labelledby="lesson-materials">
    <div className={styles.panelHeading}><h2 id="lesson-materials">Before you start</h2></div>
    <p>{lesson.summary}</p>
    <MaterialList materials={lesson.materials}/>
  </Card>;
}
