import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/session/demo-session";
import { LessonPlayer } from "@/features/activities/lesson-player/lesson-player";
import { LessonContent } from "@/features/lessons/lesson-content/lesson-content";
import { PageHeader, StatusBadge, dueLabel } from "@/features/workspace/components/components";
import { services } from "@/shared/data/services";
import { isServiceError } from "@/shared/data/mock-transport";
import { buttonClass } from "@/shared/ui/button/button";
import { Feedback } from "@/shared/ui/feedback/feedback";
import styles from "@/features/workspace/workspace.module.css";

type Params = { params: Promise<{ assignmentId: string }> };

async function load(assignmentId: string) {
  try {
    const assignment = await services.assignments.get(assignmentId);
    return { assignment, lesson: await services.lessons.get(assignment.lessonId) };
  } catch (error) {
    if (isServiceError(error) && error.code === "not-found") notFound();
    throw error;
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { assignmentId } = await params;
  const assignment = await services.assignments.get(assignmentId).catch(() => null);
  return { title: assignment ? assignment.lesson.title : "Lesson" };
}

export default async function AssignmentPage({ params }: Params) {
  const { assignmentId } = await params;
  const { user } = await requireRole("student");
  const { assignment, lesson } = await load(assignmentId);
  if (assignment.studentId !== user.id) notFound();
  const closed = assignment.status === "submitted" || assignment.status === "reviewed";

  return <>
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/assignments">My assignments</Link><span aria-hidden="true">/</span><span aria-current="page">{lesson.title}</span></nav>
    <PageHeader label={`Lesson · ${lesson.level}`} title={lesson.title}
      actions={<StatusBadge status={assignment.status}/>}/>
    <p className={styles.meta}><span>{dueLabel(assignment.dueAt)}</span><span>{lesson.activities.length} {lesson.activities.length === 1 ? "activity" : "activities"}</span>
      <span>{lesson.activities.reduce((sum, a) => sum + a.points, 0)} points</span></p>
    <LessonContent lesson={lesson}/>
    {closed
      ? <div className={styles.panel}>
          <Feedback tone="success">You already submitted this lesson.</Feedback>
          {assignment.submissionId && <p><Link className={buttonClass()} href={`/results/${assignment.submissionId}`}>See your results</Link></p>}
        </div>
      : lesson.activities.length === 0
        ? <div className={styles.panel}><Feedback>This lesson has no activities yet. Check back later.</Feedback></div>
        : <LessonPlayer assignmentId={assignment.id} activities={lesson.activities}/>}
  </>;
}
