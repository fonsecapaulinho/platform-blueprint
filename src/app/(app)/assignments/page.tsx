import type { Metadata } from "next";
import { requireRole } from "@/features/session/demo-session";
import { services } from "@/shared/data/services";
import { AssignmentCard, PageHeader, ResourceList } from "@/features/workspace/components/components";
import { FilterBar } from "@/features/workspace/filter-bar/filter-bar";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import { assignmentStatusSchema } from "@/shared/domain";

export const metadata: Metadata = { title: "My assignments" };
const m = workspaceMessages["en-US"];

export default async function AssignmentsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const { user } = await requireRole("student");
  const { q = "", status = "" } = await searchParams;
  const all = await services.assignments.listForStudent(user.id);
  const query = q.trim().toLowerCase();
  const items = all
    .filter(a => !status || a.status === status)
    .filter(a => !query || `${a.lesson.title} ${a.lesson.summary}`.toLowerCase().includes(query))
    .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"));
  return <><PageHeader label={m.student} title={m.studentAssignments}/>
    <FilterBar label={m.filterAssignments} count={items.length}
      statuses={assignmentStatusSchema.options.map(s => ({ value: s, label: m.status[s] }))}/>
    <ResourceList title={m.assignments} items={items} getKey={a => a.id}
      empty={all.length === 0 ? m.noAssignments : m.noMatches}
      render={a => <AssignmentCard item={a} role="student"/>}/></>;
}
