import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/features/session/demo-session";
import { LessonCard } from "@/features/lessons/lesson-card/lesson-card";
import { PageHeader, ResourceList } from "@/features/workspace/components/components";
import { FilterBar } from "@/features/workspace/filter-bar/filter-bar";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import { services } from "@/shared/data/services";
import { cefrLevelSchema, lessonStatusSchema } from "@/shared/domain";
import { buttonClass } from "@/shared/ui/button/button";
import { Icon } from "@/shared/ui/icon/icon";

export const metadata: Metadata = { title: "Lesson library" };
const m = workspaceMessages["en-US"];

export default async function LessonLibraryPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { user } = await requireRole("teacher");
  const { q, status } = await searchParams;
  const parsedStatus = lessonStatusSchema.safeParse(status);
  const parsedLevel = cefrLevelSchema.safeParse(status);
  const [all, lessons, students, assignments] = await Promise.all([
    services.lessons.list(),
    services.lessons.list({ query: q || undefined, status: parsedStatus.success ? parsedStatus.data : undefined,
      level: parsedLevel.success ? parsedLevel.data : undefined }),
    services.students.list(user.id),
    services.assignments.listForTeacher(user.id),
  ]);
  const mine = lessons.filter(l => l.authorId === user.id);
  const total = all.filter(l => l.authorId === user.id).length;
  const studentOptions = students.map(s => ({ id: s.id, title: s.name, detail: `Level ${s.level}` }));
  const assigned = assignments.map(a => `${a.studentId}:${a.lessonId}`);
  const newLesson = <Link className={buttonClass()} href="/library/new"><Icon name="plus"/>{m.newLesson}</Link>;

  return <>
    <PageHeader label={m.teacher} title={m.library} description="Create, reuse and assign lessons to your students." actions={newLesson}/>
    <FilterBar label={m.filterLessons} count={mine.length} placeholder="Search by title or summary" statusLabel="Status or level"
      statuses={[{ value: "published", label: m.published }, { value: "draft", label: m.draft },
        ...cefrLevelSchema.options.map(l => ({ value: l, label: `Level ${l}` }))]}/>
    <ResourceList title={m.lessonList} items={mine} getKey={l => l.id} layout="grid"
      empty={total === 0 ? m.noLessons : m.noMatches} emptyAction={total === 0 ? newLesson : undefined}
      render={lesson => <LessonCard lesson={lesson} students={studentOptions} assigned={assigned}/>}/>
  </>;
}
