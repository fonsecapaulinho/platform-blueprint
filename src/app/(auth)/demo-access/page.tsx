import type { Metadata } from "next";
import { DemoEntry } from "@/features/session/demo-entry/demo-entry";

export const metadata: Metadata = { title: "Demo access" };
export default function DemoPage() {
  return <DemoEntry />;
}
