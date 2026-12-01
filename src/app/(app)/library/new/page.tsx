import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/features/session/demo-session";
import { LessonForm } from "@/features/lessons/lesson-form/lesson-form";
import { PageHeader } from "@/features/workspace/components/components";
import styles from "@/features/workspace/workspace.module.css";

export const metadata: Metadata = { title: "Create lesson" };

export default async function NewLessonPage() {
  await requireRole("teacher");
  return <>
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/library">Lesson library</Link><span aria-hidden="true">/</span><span aria-current="page">New lesson</span></nav>
    <PageHeader label="Teacher workspace" title="Create lesson" description="Add the details, materials and activities. Save as a draft until it is ready to assign."/>
    <LessonForm lesson={null}/>
  </>;
}
