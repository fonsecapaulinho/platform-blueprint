import { requireRole } from "@/features/session/demo-session";
import { services } from "@/shared/data/services";
import { PageHeader, ResourceList } from "@/features/workspace/components";
import { workspaceMessages } from "@/features/workspace/workspace.translations";

export default async function StudentsPage() {
  const { user } = await requireRole("teacher");
  const m = workspaceMessages["en-US"];
  const students = await services.students.list(user.id);
  return <><PageHeader label={m.teacher} title={m.students}/>
    <ResourceList title={m.studentList} empty={m.noStudents} items={students.map(item => ({
      href: `/students/${item.id}`, title: item.name, detail: `${m.level}: ${item.level}`,
    }))}/></>;
}
