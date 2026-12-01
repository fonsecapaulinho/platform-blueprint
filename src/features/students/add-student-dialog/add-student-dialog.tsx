"use client";

import { useActionState, useRef } from "react";
import { useFocusFirstError } from "@/shared/ui/use-focus-error";
import { createStudent, type ActionResult } from "@/features/workspace/actions";
import { cefrLevelSchema } from "@/shared/domain/index";
import { Button } from "@/shared/ui/button/button";
import { Dialog } from "@/shared/ui/dialog/dialog";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { SelectField } from "@/shared/ui/select-field/select-field";
import { TextField } from "@/shared/ui/text-field/text-field";
import ws from "@/features/workspace/workspace.module.css";
import styles from "@/features/lessons/assign-lesson-dialog/assign-lesson-dialog.module.css";

export function AddStudentDialog({ defaultOpen = false }: { defaultOpen?: boolean }) {
  return <Dialog label="Add student" icon="plus" variant="primary" title="Add a student" defaultOpen={defaultOpen}
    description="The student is added to your class. No email or invitation is sent in this demo.">
    {close => <StudentForm close={close}/>}
  </Dialog>;
}

function StudentForm({ close }: { close: () => void }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(createStudent, { ok: false, message: "" });
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstError(formRef, state);
  const errors = state.ok ? {} : state.fieldErrors ?? {};
  const values = state.ok ? {} : state.values ?? {};
  return <form ref={formRef} action={action} className={ws.form} noValidate key={JSON.stringify(state)}>
    <TextField id="student-name" name="name" label="Full name" autoComplete="off" required error={errors.name} defaultValue={values.name}/>
    <TextField id="student-email" name="email" type="email" label="Email" autoComplete="off" required error={errors.email} defaultValue={values.email}/>
    <SelectField id="student-level" name="level" label="English level" placeholder="Choose a level" required defaultValue={values.level ?? ""}
      error={errors.level} options={cefrLevelSchema.options.map(l => ({ value: l, label: l }))}/>
    {state.message && <Feedback tone={state.ok ? "success" : "error"}>{state.message}</Feedback>}
    <div className={styles.actions}>
      <Button variant="secondary" size="inline" onClick={close}>{state.ok ? "Done" : "Cancel"}</Button>
      <Button type="submit" size="inline" pending={pending}>{pending ? "Adding…" : state.ok ? "Add another" : "Add student"}</Button>
    </div>
  </form>;
}
