import Link from "next/link";
import { services } from "@/shared/data/services";
import type { Session } from "@/shared/domain/index";
import { buttonClass } from "@/shared/ui/button/button";
import { Icon } from "@/shared/ui/icon/icon";
import { DashboardSummary, PageHeader, PendingWorkList, ResourceList, ResourceRow, StatusBadge, toPending } from "../components/components";
import { workspaceMessages } from "../workspace.translations";

const m = workspaceMessages["en-US"];
const isDone = (status: string) => status === "submitted" || status === "reviewed";

export async function StudentDashboard({ user, level }: Session) {
  const assignments = await services.assignments.listForStudent(user.id);
  const done = assignments.filter(a => isDone(a.status)).sort((a, b) => b.assignedAt.localeCompare(a.assignedAt));
  const todo = assignments.filter(a => !isDone(a.status));
  const next = [...todo].sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"))[0];
  return <>
    <PageHeader label={m.student} title={m.welcome(user.name)} description={m.studentIntro}
      actions={next && <Link className={buttonClass()} href={`/assignments/${next.id}`}>{m.continueNext} <Icon name="arrow"/></Link>}/>
    <DashboardSummary metrics={[{ label: m.active, value: todo.length, icon: "book", tone: "lavender" },
      { label: m.finished, value: done.length, icon: "check", tone: "mint" },
      ...(level ? [{ label: m.level, value: level, icon: "spark" as const, tone: "peach" as const }] : [])]}/>
    <PendingWorkList title={m.upNext} items={todo.slice(0, 3).map(a => toPending(a, "student"))} empty={m.allClear} all="/assignments"/>
    <PendingWorkList title={m.recent} items={done.slice(0, 3).map(a => toPending(a, "student"))} empty={m.noRecent}/>
  </>;
}

export async function TeacherDashboard({ user }: Session) {
  const [queue, students, library] = await Promise.all([
    services.submissions.listPendingReview(user.id), services.students.list(user.id), services.lessons.list(),
  ]);
  const lessons = library.filter(lesson => lesson.authorId === user.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return <>
    <PageHeader label={m.teacher} title={m.welcome(user.name)} description={m.teacherIntro}
      actions={<>
        <Link className={buttonClass()} href="/library/new"><Icon name="plus"/>{m.newLesson}</Link>
        <Link className={buttonClass("secondary")} href="/students?add=1"><Icon name="user"/>{m.addStudent}</Link>
      </>}/>
    <DashboardSummary metrics={[{ label: m.pending, value: queue.length, icon: "clock", tone: "peach" },
      { label: m.students, value: students.length, icon: "people", tone: "lavender" },
      { label: m.lessons, value: lessons.length, icon: "book", tone: "mint" }]}/>
    <PendingWorkList title={m.queue} empty={m.noReviews}
      emptyAction={<Link href="/library">{m.assignSomething}</Link>}
      items={queue.map(item => ({ key: item.id, href: `/results/${item.id}`, title: item.lesson.title,
        detail: item.student.name, status: item.assignment.status, dueAt: item.assignment.dueAt }))}/>
    <ResourceList title={m.lessonList} empty={m.noLessons} all="/library" items={lessons.slice(0, 2)} getKey={l => l.id}
      emptyAction={<Link className={buttonClass()} href="/library/new">{m.newLesson}</Link>}
      render={item => <ResourceRow href={`/library/${item.id}/edit`} title={item.title} detail={item.level} badge={<StatusBadge status={item.status}/>}/>}/>
  </>;
}
