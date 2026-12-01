"use client";

import { useActionState, useEffect, useState } from "react";
import { assignLesson, type ActionResult } from "@/features/workspace/actions";
import { Button } from "@/shared/ui/button/button";
import { Dialog } from "@/shared/ui/dialog/dialog";
import { DateField } from "@/shared/ui/date-field/date-field";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { SelectField } from "@/shared/ui/select-field/select-field";
import ws from "@/features/workspace/workspace.module.css";
import styles from "./assign-lesson-dialog.module.css";

type Option = { id: string; title: string; detail?: string };

/**
 * Assign one lesson to many students (from the library) or one student to a lesson
 * (from the student page). Pairs already assigned are shown but disabled.
 */
export function AssignLessonDialog({ lessons, students, assigned, label = "Assign" }: {
  lessons: Option[]; students: Option[]; assigned: string[]; label?: string;
}) {
  const subject = lessons.length === 1 ? lessons[0].title : students.length === 1 ? students[0].title : undefined;
  return <Dialog label={label} icon="people" title="Assign lesson" size="large" description={subject ? `For: ${subject}` : undefined}>
    {close => <AssignForm lessons={lessons} students={students} assigned={assigned} close={close}/>}
  </Dialog>;
}

function AssignForm({ lessons, students, assigned, close }: { lessons: Option[]; students: Option[]; assigned: string[]; close: () => void }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(assignLesson, { ok: false, message: "" });
  const [lessonId, setLessonId] = useState(lessons.length === 1 ? lessons[0].id : "");
  const [picked, setPicked] = useState<string[]>(students.length === 1 ? [students[0].id] : []);
  const [touched, setTouched] = useState(false);
  const isAssigned = (studentId: string) => lessonId !== "" && assigned.includes(`${studentId}:${lessonId}`);
  const recipients = picked.filter(id => !isAssigned(id));
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => { if (state.ok) setPicked(students.length === 1 ? [students[0].id] : []); }, [state, students]);

  const noLesson = touched && !lessonId;
  const noStudent = touched && recipients.length === 0;

  return <form action={action} className={ws.form} noValidate onSubmit={e => {
    setTouched(true);
    if (!lessonId || recipients.length === 0) e.preventDefault();
  }}>
    {lessons.length === 1 ? <input type="hidden" name="lessonId" value={lessonId}/> :
      <SelectField id="assign-lesson" name="lessonId" label="Lesson" value={lessonId} placeholder="Choose a lesson"
        onChange={setLessonId} error={noLesson ? "Choose a lesson." : undefined}
        options={lessons.map(l => ({ value: l.id, label: l.detail ? `${l.title} (${l.detail})` : l.title,
          disabled: students.length === 1 && assigned.includes(`${students[0].id}:${l.id}`) }))}/>}

    {students.length === 1 ? recipients.map(id => <input key={id} type="hidden" name="studentIds" value={id}/>) :
      <fieldset className={styles.students} aria-describedby={noStudent ? "assign-students-error" : "assign-count"}>
        <legend>Students</legend>
        <ul>{students.map(s => {
          const done = isAssigned(s.id);
          return <li key={s.id}><label className={styles.student} data-disabled={done || undefined}>
            <input type="checkbox" name="studentIds" value={s.id} disabled={done} checked={!done && picked.includes(s.id)}
              onChange={e => setPicked(p => e.target.checked ? [...p, s.id] : p.filter(x => x !== s.id))}/>
            <span><strong>{s.title}</strong>{(done || s.detail) && <small>{done ? "Already assigned" : s.detail}</small>}</span>
          </label></li>;
        })}</ul>
        {noStudent && <p id="assign-students-error" className={styles.error}>Choose at least one student.</p>}
      </fieldset>}

    {students.length === 1 && lessonId && isAssigned(students[0].id) && <Feedback tone="error">This lesson is already assigned to this student.</Feedback>}

    <DateField id="assign-due" name="dueAt" label="Due date (optional)" min={today}/>
    <p id="assign-count" className={styles.count} role="status">
      {recipients.length} {recipients.length === 1 ? "student" : "students"} selected
    </p>
    {state.message && <Feedback tone={state.ok ? "success" : "error"}>{state.message}</Feedback>}
    <div className={styles.actions}>
      <Button variant="secondary" size="inline" onClick={close}>{state.ok ? "Done" : "Cancel"}</Button>
      <Button type="submit" size="inline" pending={pending} aria-disabled={recipients.length === 0 || !lessonId || undefined}>
        {pending ? "Assigning…" : "Assign lesson"}
      </Button>
    </div>
  </form>;
}
