"use client";

import { Feedback } from "@/shared/ui/feedback";
import { Button } from "@/shared/ui/button";
import { workspaceMessages } from "@/features/workspace/workspace.translations";

export default function WorkspaceError({ retry }: { retry: () => void }) {
  const m = workspaceMessages["en-US"];
  return <><Feedback tone="error">{m.failure}</Feedback><Button onClick={retry}>{m.retry}</Button></>;
}
