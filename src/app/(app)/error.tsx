"use client";

import { AsyncState } from "@/features/workspace/components";

export default function WorkspaceError({ retry, reset }: { retry?: () => void; reset?: () => void }) {
  return <AsyncState status="error" onRetry={retry ?? reset}/>;
}
