import Link from "next/link";
import type { Lesson } from "@/shared/domain";
import { buttonClass } from "@/shared/ui/button/button";
import { Icon } from "@/shared/ui/icon/icon";
import { StatusBadge, plural } from "@/features/workspace/components/components";
import { duplicateLesson } from "@/features/workspace/actions";
import { AssignLessonDialog } from "../assign-lesson-dialog/assign-lesson-dialog";
import styles from "./lesson-card.module.css";

type Option = { id: string; title: string; detail?: string };

export function LessonCard({ lesson, students, assigned }: { lesson: Lesson; students: Option[]; assigned: string[] }) {
  const assignedCount = assigned.filter(pair => pair.endsWith(`:${lesson.id}`)).length;
  const titleId = `lesson-${lesson.id}`;
  return <article className={styles.card} aria-labelledby={titleId}>
    <div className={styles.top}><span className={styles.level}>{lesson.level}</span><StatusBadge status={lesson.status}/></div>
    <h3 id={titleId}>{lesson.title}</h3>
    <p className={styles.summary}>{lesson.summary}</p>
    <ul className={styles.meta} aria-label="Lesson contents">
      <li><Icon name="spark" width="16" height="16"/>{lesson.activities.length} {lesson.activities.length === 1 ? "activity" : "activities"}</li>
      <li><Icon name="file" width="16" height="16"/>{plural(lesson.materials.length, "material")}</li>
      <li><Icon name="people" width="16" height="16"/>{assignedCount} assigned</li>
    </ul>
    <div className={styles.actions}>
      <Link className={buttonClass("secondary")} href={`/library/${lesson.id}/edit`} aria-label={`Edit ${lesson.title}`}><Icon name="edit"/>Edit</Link>
      <form action={duplicateLesson}>
        <input type="hidden" name="lessonId" value={lesson.id}/>
        <button type="submit" className={buttonClass("ghost")} aria-label={`Duplicate ${lesson.title}`}><Icon name="copy"/>Duplicate</button>
      </form>
      {lesson.status === "published"
        ? <AssignLessonDialog label="Assign" lessons={[{ id: lesson.id, title: lesson.title }]} students={students} assigned={assigned}/>
        : <p className={styles.note}>Publish to assign</p>}
    </div>
  </article>;
}
