import type { Metadata } from "next";
import { requireRole } from "@/features/session/demo-session";
import { AddStudentDialog } from "@/features/students/add-student-dialog/add-student-dialog";
import { PageHeader, ResourceList, ResourceRow } from "@/features/workspace/components/components";
import { FilterBar } from "@/features/workspace/filter-bar/filter-bar";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import { services } from "@/shared/data/services";
import { cefrLevelSchema } from "@/shared/domain";

export const metadata: Metadata = { title: "Students" };
const m = workspaceMessages["en-US"];

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; add?: string }> }) {
  const { user } = await requireRole("teacher");
  const { q = "", status = "", add } = await searchParams;
  const [all, assignments] = await Promise.all([services.students.list(user.id), services.assignments.listForTeacher(user.id)]);
  const query = q.trim().toLowerCase();
  const students = all
    .filter(s => !status || s.level === status)
    .filter(s => !query || `${s.name} ${s.email}`.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));
  const open = (id: string) => assignments.filter(a => a.studentId === id && a.status !== "submitted" && a.status !== "reviewed").length;
  const toReview = (id: string) => assignments.filter(a => a.studentId === id && a.status === "submitted").length;

  return <>
    <PageHeader label={m.teacher} title={m.students} description="Everyone in your class, their level and what they are working on."
      actions={<AddStudentDialog defaultOpen={add === "1"}/>}/>
    <FilterBar label={m.filterStudents} count={students.length} placeholder="Search by name or email" statusLabel="Level"
      statuses={cefrLevelSchema.options.map(l => ({ value: l, label: `Level ${l}` }))}/>
    <ResourceList title={m.studentList} items={students} getKey={s => s.id} empty={all.length === 0 ? m.noStudents : m.noMatches}
      render={s => <ResourceRow href={`/students/${s.id}`} title={s.name}
        detail={`${s.email} · ${m.level} ${s.level} · ${open(s.id)} open${toReview(s.id) ? ` · ${toReview(s.id)} to review` : ""}`}/>}/>
  </>;
}
