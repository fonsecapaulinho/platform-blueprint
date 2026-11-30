import { Feedback } from "@/shared/ui/feedback";
import { workspaceMessages } from "@/features/workspace/workspace.translations";

export default function Loading() {
  return <Feedback>{workspaceMessages["en-US"].loading}</Feedback>;
}
