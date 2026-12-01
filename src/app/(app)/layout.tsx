import { requireSession } from "@/features/session/demo-session";

import { AppShell } from "@/shared/layout/app-shell/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  return <AppShell role={user.role} name={user.name}>{children}</AppShell>;
}
