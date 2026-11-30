import { requireRole } from "@/features/session/demo-session";
import { services } from "@/shared/data/services";
import { PageHeader, ResourceList, assignmentResource } from "@/features/workspace/components";
import { workspaceMessages } from "@/features/workspace/workspace.translations";

export default async function AssignmentsPage() {
  const { user } = await requireRole("student");
  const m = workspaceMessages["en-US"];
  const items = await services.assignments.listForStudent(user.id);
  return <><PageHeader label={m.student} title={m.studentAssignments}/>
    <ResourceList title={m.assignments} items={items.map(assignmentResource)} empty={m.noAssignments}/></>;
}
