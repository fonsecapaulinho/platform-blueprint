import type { Metadata } from "next";
import { requireSession } from "@/features/session/demo-session";
import { StudentDashboard, TeacherDashboard } from "@/features/workspace/dashboards/dashboards";
import { workspaceMessages } from "@/features/workspace/workspace.translations";
import { Feedback } from "@/shared/ui/feedback/feedback";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  const session = await requireSession();

  return (
    <>
      {denied !== undefined && (
        <Feedback tone="error">
          {workspaceMessages["en-US"].denied(denied === "teacher" ? "teacher" : "student")}
        </Feedback>
      )}
      {session.user.role === "teacher" ? <TeacherDashboard {...session}/> : <StudentDashboard {...session}/>}
    </>
  );
}
