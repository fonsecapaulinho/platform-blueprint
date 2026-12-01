import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/session/demo-session";
import { AssignLessonDialog } from "@/features/lessons/assign-lesson-dialog/assign-lesson-dialog";
import { AssignmentCard, DashboardSummary, PageHeader, ResourceList, ResourceRow, StatusBadge } from "@/features/workspace/components/components";
import { services } from "@/shared/data/services";
import { isServiceError } from "@/shared/data/mock-transport";
import styles from "@/features/workspace/workspace.module.css";

type Params = { params: Promise<{ studentId: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { studentId } = await params;
  const student = await services.students.get(studentId).catch(() => null);
  return { title: student ? student.name : "Student" };
}

export default async function StudentDetailsPage({ params }: Params) {
  const { studentId } = await params;
  const { user } = await requireRole("teacher");
  const student = await services.students.get(studentId).catch(error => {
    if (isServiceError(error) && error.code === "not-found") notFound();
    throw error;
  });
  if (student.teacherId !== user.id) notFound();

  const [all, lessons] = await Promise.all([services.assignments.listForTeacher(user.id), services.lessons.list({ status: "published" })]);
  const assignments = all.filter(a => a.studentId === student.id);
  const handedIn = assignments.filter(a => a.submissionId && (a.status === "submitted" || a.status === "reviewed"));
  const reviewed = assignments.filter(a => a.status === "reviewed").length;
  const open = assignments.length - handedIn.length;
  const assigned = assignments.map(a => `${a.studentId}:${a.lessonId}`);
  const available = lessons.filter(l => !assigned.includes(`${student.id}:${l.id}`));

  return <>
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/students">Students</Link><span aria-hidden="true">/</span><span aria-current="page">{student.name}</span></nav>
    <PageHeader label={`Student · Level ${student.level}`} title={student.name} description={student.email}
      actions={available.length > 0
        ? <AssignLessonDialog label="Assign lesson" students={[{ id: student.id, title: student.name }]} assigned={assigned}
            lessons={available.map(l => ({ id: l.id, title: l.title, detail: l.level }))}/>
        : <p className={styles.empty}>Every published lesson is already assigned.</p>}/>
    <DashboardSummary metrics={[{ label: "Assigned", value: assignments.length }, { label: "Open", value: open },
      { label: "Awaiting review", value: handedIn.length - reviewed }, { label: "Reviewed", value: reviewed }]}/>
    <ResourceList title="Assigned lessons" items={assignments} getKey={a => a.id} empty="No lessons assigned yet."
      render={a => <AssignmentCard item={a} role="teacher"/>}/>
    <ResourceList title="Submissions" items={handedIn} getKey={a => a.id} empty="Nothing submitted yet."
      render={a => <ResourceRow href={`/results/${a.submissionId}`} title={a.lesson.title}
        detail={`${a.attemptCount} ${a.attemptCount === 1 ? "attempt" : "attempts"} · ${a.status === "reviewed" ? "Feedback sent" : "Needs your review"}`}
        badge={<StatusBadge status={a.status}/>}/>}/>
  </>;
}
