"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFocusFirstError } from "@/shared/ui/use-focus-error";
import { saveReview, type ActionResult } from "@/features/workspace/actions";
import { Button } from "@/shared/ui/button/button";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { TextArea } from "@/shared/ui/text-area/text-area";
import { TextField } from "@/shared/ui/text-field/text-field";
import ws from "@/features/workspace/workspace.module.css";

export function TeacherReviewForm({ submissionId, maxPoints, comment, awardedPoints, submitted }: {
  submissionId: string; maxPoints: number; comment: string; awardedPoints: number | null; submitted: boolean;
}) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveReview, { ok: false, message: "" });
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => { setHydrated(true); }, []);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);
  const errors = state.fieldErrors ?? {};
  const values = state.values;
  return <section className={ws.panel} aria-labelledby="review-title">
    <div className={ws.panelHeading}><h2 id="review-title">{comment ? "Update your review" : "Review this submission"}</h2></div>
    {!submitted ? <Feedback>The student has not submitted yet. You can review once they hand it in.</Feedback> :
    <form ref={formRef} action={action} className={ws.form} noValidate key={JSON.stringify(state)}>
      <input type="hidden" name="submissionId" value={submissionId}/>
      <input type="hidden" name="maxPoints" value={maxPoints}/>
      <TextArea id="review-comment" name="comment" label="Feedback for the student" defaultValue={values?.comment ?? comment} required minLength={10} disabled={!hydrated}
        error={errors.comment} hint="At least 10 characters. The student sees this exactly as written."/>
      <TextField id="review-points" name="awardedPoints" label={`Points (0–${maxPoints})`} type="number" inputMode="numeric"
        min={0} max={maxPoints} step={1} disabled={!hydrated} defaultValue={values?.awardedPoints ?? awardedPoints ?? ""} error={errors.awardedPoints} hint="Leave empty to grade later."/>
      {state.message && <Feedback tone={state.ok ? "success" : "error"}>{state.message}</Feedback>}
      <Button type="submit" pending={pending} disabled={!hydrated} size="inline">{pending ? "Saving…" : "Save feedback"}</Button>
    </form>}
  </section>;
}
