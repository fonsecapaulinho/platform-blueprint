import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/features/session/demo-session";
import { AnswerReview, AttemptHistory, FeedbackPanel, ScoreSummary } from "@/features/results/results";
import { TeacherReviewForm } from "@/features/results/teacher-review-form/teacher-review-form";
import { Card, PageHeader, StatusBadge } from "@/features/workspace/components/components";
import { services } from "@/shared/data/services";
import { isServiceError } from "@/shared/data/mock-transport";
import styles from "@/features/workspace/workspace.module.css";

type Props = { params: Promise<{ submissionId: string }>; searchParams: Promise<{ attempt?: string }> };

export const metadata: Metadata = { title: "Results" };

async function load(submissionId: string) {
  try {
    const view = await services.submissions.get(submissionId);
    const [lesson, feedback, student] = await Promise.all([
      services.lessons.get(view.lesson.id), services.feedback.listForSubmission(submissionId), services.students.get(view.studentId),
    ]);
    return { view, lesson, feedback, student };
  } catch (error) {
    if (isServiceError(error) && error.code === "not-found") notFound();
    throw error;
  }
}

export default async function ResultsPage({ params, searchParams }: Props) {
  const [{ submissionId }, { attempt }] = await Promise.all([params, searchParams]);
  const { user } = await requireSession();
  const { view, lesson, feedback, student } = await load(submissionId);
  const allowed = user.role === "student" ? view.studentId === user.id : student.teacherId === user.id;
  if (!allowed) notFound();

  const isTeacher = user.role === "teacher";
  const selected = view.attempts.find(a => a.id === attempt) ?? null;
  const shown = selected ? lesson.activities.filter(a => a.id === selected.activityId) : lesson.activities;
  const teacherFeedback = feedback.find(f => f.source === "teacher") ?? null;
  const totalPoints = lesson.activities.reduce((sum, a) => sum + a.points, 0);
  const basePath = `/results/${submissionId}`;

  return <>
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
      {isTeacher ? <Link href={`/students/${student.id}`}>{student.name}</Link> : <Link href="/assignments">My assignments</Link>}
      <span aria-hidden="true">/</span><span aria-current="page">Results</span>
    </nav>
    <PageHeader label={isTeacher ? `Submission · ${student.name}` : "Your results"} title={lesson.title}
      actions={<StatusBadge status={view.assignment.status}/>}/>
    <ScoreSummary submission={view} totalPoints={totalPoints} awardedPoints={teacherFeedback?.awardedPoints ?? null}/>
    <div className={styles.twoCol}>
      <div>
        {isTeacher && <TeacherReviewForm submissionId={view.id} maxPoints={totalPoints} comment={teacherFeedback?.comment ?? ""}
          awardedPoints={teacherFeedback?.awardedPoints ?? null} submitted={view.submittedAt !== null}/>}
        <FeedbackPanel entries={feedback} viewer={isTeacher ? "teacher" : "student"}/>
        {shown.map(activity => <Card key={activity.id} aria-labelledby={`review-${activity.id}`}>
          <div className={styles.panelHeading}><h2 id={`review-${activity.id}`}>{activity.title}</h2><span className={styles.empty}>{activity.points} pts</span></div>
          <AnswerReview activity={activity} attempt={view.attempts.find(a => a.activityId === activity.id)}/>
        </Card>)}
      </div>
      <aside aria-label="Attempt history">
        <AttemptHistory attempts={view.attempts} activities={lesson.activities} selected={selected?.id ?? null} basePath={basePath}/>
      </aside>
    </div>
  </>;
}
