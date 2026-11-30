import { services } from "@/shared/data/services";
import type { Session } from "@/shared/domain";
import { assignmentResource, DashboardSummary, PageHeader, ResourceList } from "./components";
import { workspaceMessages } from "./workspace.translations";

const m = workspaceMessages["en-US"];

export async function StudentDashboard({ user, level }: Session) {
  const assignments = await services.assignments.listForStudent(user.id);
  const done = assignments.filter(a => a.status === "submitted" || a.status === "reviewed")
    .sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
  const todo = assignments.filter(a => a.status !== "submitted" && a.status !== "reviewed")
    .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"));
  return <>
    <PageHeader label={m.student} title={m.welcome(user.name)} description={m.studentIntro}/>
    <DashboardSummary metrics={[{ label: m.active, value: todo.length }, { label: m.finished, value: done.length },
      ...(level ? [{ label: m.level, value: level }] : [])]}/>
    <ResourceList title={m.upNext} items={todo.slice(0, 3).map(assignmentResource)} empty={m.allClear} all="/assignments"/>
    <ResourceList title={m.recent} items={done.slice(0, 3).map(assignmentResource)} empty={m.noRecent}/>
  </>;
}

export async function TeacherDashboard({ user }: Session) {
  const [queue, students, library] = await Promise.all([
    services.submissions.listPendingReview(user.id), services.students.list(user.id), services.lessons.list(),
  ]);
  const lessons = library.filter(lesson => lesson.authorId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return <>
    <PageHeader label={m.teacher} title={m.welcome(user.name)} description={m.teacherIntro}/>
    <DashboardSummary metrics={[{ label: m.pending, value: queue.length }, { label: m.students, value: students.length },
      { label: m.lessons, value: lessons.length }]}/>
    <ResourceList title={m.queue} empty={m.noReviews} items={queue.map(item => ({
      href: `/results/${item.id}`, title: item.lesson.title, detail: item.student.name, badge: m.status.submitted, tone: "submitted",
    }))}/>
    <ResourceList title={m.lessonList} empty={m.noLessons} all="/library" items={lessons.slice(0, 2).map(item => ({
      href: `/library/${item.id}/edit`, title: item.title, detail: item.level, badge: m[item.status],
    }))}/>
  </>;
}
