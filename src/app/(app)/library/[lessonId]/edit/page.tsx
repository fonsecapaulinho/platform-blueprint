import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/features/session/demo-session";
import { LessonForm } from "@/features/lessons/lesson-form/lesson-form";
import { PageHeader, StatusBadge } from "@/features/workspace/components/components";
import { services } from "@/shared/data/services";
import { isServiceError } from "@/shared/data/mock-transport";
import { Feedback } from "@/shared/ui/feedback/feedback";
import styles from "@/features/workspace/workspace.module.css";

type Props = { params: Promise<{ lessonId: string }>; searchParams: Promise<{ saved?: string; duplicated?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lessonId } = await params;
  const lesson = await services.lessons.get(lessonId).catch(() => null);
  return { title: lesson ? `Edit ${lesson.title}` : "Edit lesson" };
}

export default async function EditLessonPage({ params, searchParams }: Props) {
  const [{ lessonId }, { saved, duplicated }] = await Promise.all([params, searchParams]);
  const { user } = await requireRole("teacher");
  const lesson = await services.lessons.get(lessonId).catch(error => {
    if (isServiceError(error) && error.code === "not-found") notFound();
    throw error;
  });
  if (lesson.authorId !== user.id) notFound();
  return <>
    <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link href="/library">Lesson library</Link><span aria-hidden="true">/</span><span aria-current="page">{lesson.title}</span></nav>
    <PageHeader label={`Edit lesson · ${lesson.level}`} title={lesson.title} actions={<StatusBadge status={lesson.status}/>}/>
    {saved && <div className={styles.notice}><Feedback tone="success">Lesson created. You can keep editing it here.</Feedback></div>}
    {duplicated && <div className={styles.notice}><Feedback tone="success">Copy created as a draft. Rename it and adjust what you need.</Feedback></div>}
    <LessonForm lesson={lesson}/>
  </>;
}
