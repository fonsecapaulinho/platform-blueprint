"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Activity, Answer } from "@/shared/domain/index";
import { submitAssignment } from "@/features/workspace/actions";
import { Button } from "@/shared/ui/button/button";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { ActivityRenderer, activityProgress, validateActivity, type Errors } from "../activities";
import styles from "../activities.module.css";

/** Activities + SubmissionBar. Answers stay in memory until the server confirms the submission. */
export function LessonPlayer({ assignmentId, activities }: { assignmentId: string; activities: Activity[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, Answer[]>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => { setHydrated(true); }, []);

  const [done, total] = activities.reduce(([d, t], a) => {
    const [ad, at] = activityProgress(a, answers[a.id] ?? []);
    return [d + ad, t + at];
  }, [0, 0]);

  const change = (activityId: string, next: Answer[]) => {
    setAnswers(prev => ({ ...prev, [activityId]: next }));
    if (Object.keys(errors).length > 0) {
      const activity = activities.find(a => a.id === activityId);
      if (activity) {
        const remaining = validateActivity(activity, next);
        setErrors(prev => Object.fromEntries(Object.entries(prev).filter(([key]) => !key.startsWith(`${activityId}-`) || key in remaining)));
      }
    }
  };

  async function submit() {
    if (inFlight.current) return;
    const found = activities.reduce<Errors>((all, a) => ({ ...all, ...validateActivity(a, answers[a.id] ?? []) }), {});
    setErrors(found);
    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      setStatus({ tone: "error", text: `${Object.keys(found).length} ${Object.keys(found).length === 1 ? "answer needs" : "answers need"} your attention before you submit.` });
      const field = document.getElementById(firstKey);
      const target = field?.matches("input, textarea") ? field : field?.querySelector<HTMLElement>("input, textarea");
      (target ?? field)?.focus();
      return;
    }
    inFlight.current = true;
    setPending(true);
    setStatus(null);
    const result = await submitAssignment(assignmentId, activities.map(a => ({ activityId: a.id, answers: answers[a.id] ?? [] })));
    if (result.ok && result.submissionId) {
      setStatus({ tone: "success", text: result.message });
      router.push(`/results/${result.submissionId}`);
      return;
    }
    inFlight.current = false;
    setPending(false);
    setStatus({ tone: "error", text: result.message });
  }

  return <form noValidate onSubmit={e => { e.preventDefault(); void submit(); }} aria-label="Lesson activities">
    {activities.map((activity, index) => <section key={activity.id} className={styles.activity} aria-labelledby={`${activity.id}-title`}>
      <header className={styles.activityHeader}>
        <p className={styles.step}>Activity {index + 1} of {activities.length} · {activity.points} pts</p>
        <h2 id={`${activity.id}-title`}>{activity.title}</h2>
        {activity.instructions && <p>{activity.instructions}</p>}
      </header>
      <ActivityRenderer activity={activity} answers={answers[activity.id] ?? []} errors={errors} disabled={pending || !hydrated}
        onChange={next => change(activity.id, next)}/>
    </section>)}

    <div className={styles.submissionBar}>
      <div className={styles.progress}>
        <p id="progress-label"><strong>{done}</strong> of {total} answered</p>
        <progress value={done} max={total || 1} aria-labelledby="progress-label"/>
      </div>
      <Button type="submit" pending={pending} disabled={!hydrated} className={styles.submit}>{pending ? "Submitting…" : "Submit answers"}</Button>
      <div className={styles.status}>
        {status && <Feedback tone={status.tone}>{status.text}</Feedback>}
      </div>
    </div>
  </form>;
}
