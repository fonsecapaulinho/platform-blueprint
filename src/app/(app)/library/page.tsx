import { requireRole } from "@/features/session/demo-session";
import { services } from "@/shared/data/services";
import { PageHeader, ResourceList } from "@/features/workspace/components";
import { workspaceMessages } from "@/features/workspace/workspace.translations";

export default async function LessonLibraryPage() {
  const { user } = await requireRole("teacher");
  const m = workspaceMessages["en-US"];
  const lessons = (await services.lessons.list()).filter(item => item.authorId === user.id);
  return <><PageHeader label={m.teacher} title={m.library}/>
    <ResourceList title={m.lessonList} empty={m.noLessons} items={lessons.map(item => ({
      href: `/library/${item.id}/edit`, title: item.title, detail: item.level, badge: m[item.status],
    }))}/></>;
}
