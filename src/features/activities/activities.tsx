"use client";

import { useId, type ReactNode } from "react";
import type { Activity, ActivityType, Answer, GapFillActivity, MultipleChoiceActivity, WritingActivity } from "@/shared/domain";
import { Icon } from "@/shared/ui/icon/icon";
import styles from "./activities.module.css";

export type Errors = Record<string, string>;
type Props<A extends Activity> = {
  activity: A; answers: Answer[]; onChange: (answers: Answer[]) => void; errors: Errors; disabled?: boolean;
};

/** fieldset + legend, with the error tied to the group via aria-describedby. */
export function QuestionFrame({ id, legend, error, hint, children, number }: {
  id: string; legend: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; number?: number;
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return <fieldset className={styles.frame} id={id} aria-describedby={describedBy} data-invalid={error ? "" : undefined}>
    <legend>{number !== undefined && <span className={styles.number}>{number}.</span>}{legend}</legend>
    {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
    {children}
    {error && <p id={`${id}-error`} className={styles.error}><Icon name="alert" width="16" height="16"/>{error}</p>}
  </fieldset>;
}

export const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

function MultipleChoice({ activity, answers, onChange, errors, disabled }: Props<MultipleChoiceActivity>) {
  const pick = (questionId: string, selectedOptionId: string) => onChange(activity.questions.map(q =>
    q.id === questionId ? { type: "multiple-choice", questionId, selectedOptionId }
      : answers.find(a => a.questionId === q.id) ?? { type: "multiple-choice", questionId: q.id, selectedOptionId: null }));
  return <>{activity.questions.map((q, index) => {
    const id = `${activity.id}-${q.id}`;
    const current = answers.find(a => a.questionId === q.id);
    const selected = current?.type === "multiple-choice" ? current.selectedOptionId : null;
    return <QuestionFrame key={q.id} id={id} number={index + 1} legend={q.prompt} error={errors[id]}>
      <div className={styles.options}>{q.options.map(o => <label key={o.id} className={styles.option}>
        <input type="radio" name={id} value={o.id} checked={selected === o.id} disabled={disabled}
          aria-invalid={errors[id] ? true : undefined} onChange={() => pick(q.id, o.id)}/>
        <span>{o.text}</span>
      </label>)}</div>
    </QuestionFrame>;
  })}</>;
}

function GapFill({ activity, answers, onChange, errors, disabled }: Props<GapFillActivity>) {
  const fill = (questionId: string, gapId: string, value: string) => onChange(activity.questions.map(q => {
    const prev = answers.find(a => a.questionId === q.id);
    const gaps = prev?.type === "gap-fill" ? prev.gaps : {};
    return { type: "gap-fill", questionId: q.id, gaps: q.id === questionId ? { ...gaps, [gapId]: value } : gaps };
  }));
  return <>{activity.questions.map((q, index) => {
    const id = `${activity.id}-${q.id}`;
    const current = answers.find(a => a.questionId === q.id);
    const gaps = current?.type === "gap-fill" ? current.gaps : {};
    const parts = q.template.split(/\{\{([^}]+)\}\}/);
    let gapNumber = 0;
    return <QuestionFrame key={q.id} id={id} number={index + 1} legend={`Sentence ${index + 1}`} error={errors[id]}>
      <p className={styles.sentence}>{parts.map((part, i) => {
        if (i % 2 === 0) return <span key={i}>{part}</span>;
        gapNumber += 1;
        const value = gaps[part] ?? "";
        return <input key={i} id={`${id}-${part}`} className={styles.gap} value={value} disabled={disabled}
          aria-label={`Sentence ${index + 1}, gap ${gapNumber}`} aria-invalid={errors[id] && !value.trim() ? true : undefined}
          autoComplete="off" spellCheck={false} size={Math.max(8, value.length + 1)}
          onChange={e => fill(q.id, part, e.target.value)}/>;
      })}</p>
    </QuestionFrame>;
  })}</>;
}

function Writing({ activity, answers, onChange, errors, disabled }: Props<WritingActivity>) {
  const id = `${activity.id}-text`;
  const counterId = useId();
  const current = answers[0];
  const text = current?.type === "writing" ? current.text : "";
  const count = words(text);
  return <QuestionFrame id={`${activity.id}-writing`} legend={activity.prompt} error={errors[id]}
    hint={`Write ${activity.minWords}–${activity.maxWords} words.`}>
    <label htmlFor={id} className={styles.srOnly}>Your answer</label>
    <textarea id={id} className={styles.textarea} rows={8} value={text} disabled={disabled}
      aria-describedby={counterId} aria-invalid={errors[id] ? true : undefined}
      onChange={e => onChange([{ type: "writing", questionId: activity.id, text: e.target.value }])}/>
    <p id={counterId} className={styles.counter} data-over={count > activity.maxWords || undefined}>
      {count} / {activity.maxWords} words{count < activity.minWords ? ` · ${activity.minWords - count} more needed` : ""}
    </p>
  </QuestionFrame>;
}

type Entry<A extends Activity> = {
  Component: (props: Props<A>) => ReactNode;
  /** Errors keyed by the id of the element that should receive focus. */
  validate: (activity: A, answers: Answer[]) => Errors;
  /** [answered, total] answerable items. */
  progress: (activity: A, answers: Answer[]) => [number, number];
};
type Registry = { [K in ActivityType]: Entry<Extract<Activity, { type: K }>> };

const writingText = (answers: Answer[]) => answers[0]?.type === "writing" ? answers[0].text : "";

/** Adding a fourth activity type means one component and one entry here — nothing else changes. */
export const activityRegistry: Registry = {
  "multiple-choice": {
    Component: MultipleChoice,
    validate: (activity, answers) => Object.fromEntries(activity.questions
      .filter(q => !answers.some(a => a.questionId === q.id && a.type === "multiple-choice" && a.selectedOptionId))
      .map(q => [`${activity.id}-${q.id}`, "Choose an answer."])),
    progress: (activity, answers) => [activity.questions.filter(q =>
      answers.some(a => a.questionId === q.id && a.type === "multiple-choice" && a.selectedOptionId)).length, activity.questions.length],
  },
  "gap-fill": {
    Component: GapFill,
    validate: (activity, answers) => Object.fromEntries(activity.questions.flatMap(q => {
      const a = answers.find(x => x.questionId === q.id);
      return q.gaps.every(g => a?.type === "gap-fill" && a.gaps[g.id]?.trim()) ? [] : [[`${activity.id}-${q.id}`, "Fill in every gap."]];
    })),
    progress: (activity, answers) => [activity.questions.filter(q => {
      const a = answers.find(x => x.questionId === q.id);
      return q.gaps.every(g => a?.type === "gap-fill" && a.gaps[g.id]?.trim());
    }).length, activity.questions.length],
  },
  writing: {
    Component: Writing,
    validate: (activity, answers) => {
      const count = words(writingText(answers));
      if (count < activity.minWords) return { [`${activity.id}-text`]: `Write at least ${activity.minWords} words (you have ${count}).` };
      if (count > activity.maxWords) return { [`${activity.id}-text`]: `Keep it to ${activity.maxWords} words or fewer (you have ${count}).` };
      return {};
    },
    progress: (activity, answers) => [words(writingText(answers)) >= activity.minWords ? 1 : 0, 1],
  },
};

function entryFor(activity: Activity) {
  return (activityRegistry as unknown as Record<string, Entry<Activity> | undefined>)[activity.type];
}
export const validateActivity = (activity: Activity, answers: Answer[]): Errors => entryFor(activity)?.validate(activity, answers) ?? {};
export const activityProgress = (activity: Activity, answers: Answer[]): [number, number] => entryFor(activity)?.progress(activity, answers) ?? [0, 0];

/** Dispatches on activity.type; an unknown type shows a notice instead of breaking the page. */
export function ActivityRenderer(props: Props<Activity>) {
  const entry = entryFor(props.activity);
  if (!entry) return <p className={styles.unsupported} role="note"><Icon name="alert"/>This activity type is not supported yet.</p>;
  return <entry.Component {...props}/>;
}
