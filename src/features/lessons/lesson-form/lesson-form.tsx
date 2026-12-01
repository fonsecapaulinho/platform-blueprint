"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { saveLesson } from "@/features/workspace/actions";
import { ActivityRenderer } from "@/features/activities/activities";
import { activitySchema, cefrLevelSchema, lessonDraftSchema, materialKindSchema,
  type Activity, type Answer, type CefrLevel, type Lesson, type LessonDraft, type LessonStatus, type MaterialKind } from "@/shared/domain";
import { Button } from "@/shared/ui/button/button";
import { Feedback } from "@/shared/ui/feedback/feedback";
import { Icon } from "@/shared/ui/icon/icon";
import { SelectField } from "@/shared/ui/select-field/select-field";
import { TextArea } from "@/shared/ui/text-area/text-area";
import { TextField } from "@/shared/ui/text-field/text-field";
import ws from "@/features/workspace/workspace.module.css";
import styles from "./lesson-form.module.css";

type MaterialRow = { key: string; title: string; kind: MaterialKind; url: string; description: string };
type Question = { key: string; prompt: string; options: string; correct: string };
type Base = { key: string; title: string; instructions: string; points: string };
type ActivityRow =
  | Base & { type: "multiple-choice"; questions: Question[] }
  | Base & { type: "gap-fill"; sentences: string }
  | Base & { type: "writing"; prompt: string; minWords: string; maxWords: string };
type Model = { title: string; summary: string; level: CefrLevel | ""; status: LessonStatus; materials: MaterialRow[]; activities: ActivityRow[] };

let seq = 0;
const key = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(seq++).toString(36)}`;
const lines = (text: string) => text.split("\n").map(l => l.trim()).filter(Boolean);
const typeLabel = { "multiple-choice": "Multiple choice", "gap-fill": "Gap fill", writing: "Writing" } as const;

function fromLesson(lesson: Lesson | null): Model {
  if (!lesson) return { title: "", summary: "", level: "", status: "draft", materials: [], activities: [] };
  return {
    title: lesson.title, summary: lesson.summary, level: lesson.level, status: lesson.status,
    materials: lesson.materials.map(m => ({ key: m.id, title: m.title, kind: m.kind, url: m.url, description: m.description ?? "" })),
    activities: lesson.activities.map((a): ActivityRow => {
      const base = { key: a.id, title: a.title, instructions: a.instructions ?? "", points: String(a.points) };
      if (a.type === "multiple-choice") return { ...base, type: a.type, questions: a.questions.map(q => ({
        key: q.id, prompt: q.prompt, options: q.options.map(o => o.text).join("\n"),
        correct: String(q.options.findIndex(o => o.id === q.correctOptionId)) })) };
      if (a.type === "gap-fill") return { ...base, type: a.type, sentences: a.questions.map(q => q.gaps.reduce(
        (t, g) => t.replace(`{{${g.id}}}`, `[${[g.answer, ...g.alternatives].join("|")}]`), q.template)).join("\n") };
      return { ...base, type: a.type, prompt: a.prompt, minWords: String(a.minWords), maxWords: String(a.maxWords) };
    }),
  };
}

function toActivity(row: ActivityRow): unknown {
  const base = { id: row.key, title: row.title.trim(), instructions: row.instructions.trim() || undefined, points: Number(row.points) };
  if (row.type === "multiple-choice") return { ...base, type: row.type, questions: row.questions.map(q => {
    const options = lines(q.options).map((text, i) => ({ id: `${q.key}-o${i + 1}`, text }));
    return { id: q.key, prompt: q.prompt.trim(), options, correctOptionId: options[Number(q.correct)]?.id ?? "" };
  }) };
  if (row.type === "gap-fill") return { ...base, type: row.type, questions: lines(row.sentences).map((sentence, i) => {
    const gaps: { id: string; answer: string; alternatives: string[] }[] = [];
    const template = sentence.replace(/\[([^\]]+)\]/g, (_, inner: string) => {
      const [answer, ...alternatives] = inner.split("|").map(s => s.trim()).filter(Boolean);
      const id = `g${gaps.length + 1}`;
      gaps.push({ id, answer: answer ?? "", alternatives });
      return `{{${id}}}`;
    });
    return { id: `${row.key}-s${i + 1}`, template, gaps };
  }) };
  return { ...base, type: row.type, prompt: row.prompt.trim(), minWords: Number(row.minWords), maxWords: Number(row.maxWords) };
}

const toDraft = (m: Model): LessonDraft => ({
  title: m.title.trim(), summary: m.summary.trim(), level: m.level as CefrLevel, status: m.status, authorId: "self",
  materials: m.materials.map(r => ({ id: r.key, title: r.title.trim(), kind: r.kind, url: r.url.trim(), description: r.description.trim() || undefined })),
  activities: m.activities.map(toActivity) as Activity[],
});

const friendly: Record<string, string> = {
  title: "Enter a title.", summary: "Enter a short summary (up to 400 characters).", level: "Choose a level.",
  url: "Enter a full address starting with https://", prompt: "Enter the question or prompt.",
  options: "Enter at least two options, one per line, and pick the correct one.", sentences: "Write at least one sentence and mark every gap like [answer].",
  points: "Enter a whole number above 0.", minWords: "Enter a whole number above 0.", maxWords: "Max words must be at least the min words.",
  questions: "Add at least one question.", add: "Add at least one question.", status: "Add at least one activity before publishing.",
};

/** Turns a schema path into the id of the field that should show the error and take focus. */
function fieldFor(path: (string | number | symbol)[], model: Model): string {
  const [head, i, field, , sub] = path.map(String);
  if (head === "materials" && field) return `lf-materials-${i}-${field}`;
  if (head !== "activities" || i === undefined) return `lf-${head}`;
  const row = model.activities[Number(i)];
  if (field === "questions") {
    if (row?.type === "gap-fill") return `lf-activities-${i}-sentences`;
    if (path.length <= 3) return `lf-activities-${i}-add`;
    return `lf-activities-${i}-q-${String(path[3])}-${sub === "prompt" ? "prompt" : "options"}`;
  }
  return `lf-activities-${i}-${field ?? "title"}`;
}
const messageFor = (id: string, fallback: string) => friendly[id.split("-").at(-1) ?? ""] ?? friendly[id.replace(/^lf-/, "")] ?? fallback;

export function LessonForm({ lesson }: { lesson: Lesson | null }) {
  const router = useRouter();
  const [model, setModel] = useState<Model>(() => fromLesson(lesson));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, Answer[]>>({});
  const [newType, setNewType] = useState<ActivityRow["type"]>("multiple-choice");
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Model>(k: K, v: Model[K]) => setModel(m => ({ ...m, [k]: v }));
  const setMaterial = (i: number, patch: Partial<MaterialRow>) => set("materials", model.materials.map((r, j) => j === i ? { ...r, ...patch } : r));
  const setActivity = (i: number, patch: Partial<ActivityRow>) => set("activities", model.activities.map((r, j) => j === i ? { ...r, ...patch } as ActivityRow : r));
  const move = (i: number, by: number) => { const next = [...model.activities]; [next[i], next[i + by]] = [next[i + by], next[i]]; set("activities", next); };
  const err = (id: string) => errors[id];

  function addActivity() {
    const base = { key: key("act"), title: "", instructions: "", points: "10" };
    const row: ActivityRow = newType === "multiple-choice" ? { ...base, type: newType, questions: [{ key: key("q"), prompt: "", options: "", correct: "0" }] }
      : newType === "gap-fill" ? { ...base, type: newType, sentences: "" }
      : { ...base, type: newType, prompt: "", minWords: "50", maxWords: "150" };
    set("activities", [...model.activities, row]);
    requestAnimationFrame(() => document.getElementById(`lf-activities-${model.activities.length}-title`)?.focus());
  }

  function report(found: Record<string, string>, text: string) {
    setErrors(found);
    setStatus({ tone: "error", text });
    requestAnimationFrame(() => {
      const first = Object.keys(found).map(id => document.getElementById(id)).find(Boolean);
      first?.focus();
    });
  }

  async function submit() {
    if (pending) return;
    const draft = toDraft(model);
    const parsed = lessonDraftSchema.safeParse(draft);
    const found: Record<string, string> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) {
      const id = fieldFor(issue.path, model);
      found[id] ??= messageFor(id, issue.message);
    }
    if (model.status === "published" && model.activities.length === 0) found["lf-status"] = friendly.status;
    if (Object.keys(found).length > 0) return report(found, `${Object.keys(found).length} ${Object.keys(found).length === 1 ? "field needs" : "fields need"} attention.`);
    setPending(true); setErrors({}); setStatus(null);
    const result = await saveLesson(lesson?.id ?? null, draft);
    setPending(false);
    if (!result.ok) {
      const mapped = Object.fromEntries(Object.entries(result.fieldErrors ?? {}).map(([path, message]) => {
        const id = fieldFor(path.split("."), model);
        return [id, path === "title" ? message : messageFor(id, message)];
      }));
      return report(mapped, result.message);
    }
    if (!lesson && result.id) router.push(`/library/${result.id}/edit?saved=1`);
    else { setStatus({ tone: "success", text: result.message }); router.refresh(); }
  }

  const previewActivities = model.activities.map(row => ({ row, parsed: activitySchema.safeParse(toActivity(row)) }));

  return <form ref={formRef} noValidate onSubmit={e => { e.preventDefault(); void submit(); }} className={styles.form} aria-label={lesson ? "Edit lesson" : "Create lesson"}>
    <div className={styles.toolbar}>
      <Button size="inline" variant="secondary" aria-pressed={preview} onClick={() => setPreview(p => !p)}>
        <Icon name={preview ? "edit" : "eye"}/>{preview ? "Back to editing" : "Preview as student"}
      </Button>
    </div>

    {preview ? <section aria-label="Student preview" className={styles.preview}>
      <p className={ws.kicker}>Preview · {model.level || "No level"}</p>
      <h2>{model.title || "Untitled lesson"}</h2><p>{model.summary}</p>
      {model.materials.length > 0 && <ul className={styles.previewMaterials}>{model.materials.map(r => <li key={r.key}>{r.title || r.url} ({r.kind})</li>)}</ul>}
      {previewActivities.length === 0 && <p className={ws.empty}>No activities yet.</p>}
      {previewActivities.map(({ row, parsed }, i) => <section key={row.key} className={styles.previewActivity} aria-labelledby={`pv-${row.key}`}>
        <h3 id={`pv-${row.key}`}>{i + 1}. {row.title || typeLabel[row.type]}</h3>
        {parsed.success ? <ActivityRenderer activity={parsed.data} answers={previewAnswers[row.key] ?? []} errors={{}}
            onChange={a => setPreviewAnswers(p => ({ ...p, [row.key]: a }))}/>
          : <Feedback>Finish this activity to preview it.</Feedback>}
      </section>)}
    </section> : <>

    <fieldset className={styles.section}>
      <legend>Lesson details</legend>
      <TextField id="lf-title" label="Title" value={model.title} maxLength={160} onChange={e => set("title", e.target.value)} error={err("lf-title")}/>
      <TextArea id="lf-summary" label="Summary" rows={3} value={model.summary} maxLength={400} onChange={e => set("summary", e.target.value)}
        error={err("lf-summary")} hint={`${model.summary.length}/400 characters. Students see this before starting.`}/>
      <div className={styles.pair}>
        <SelectField id="lf-level" label="Level" placeholder="Choose a level" value={model.level} error={err("lf-level")}
          onChange={value => set("level", value as CefrLevel)} options={cefrLevelSchema.options.map(l => ({ value: l, label: l }))}/>
        <SelectField id="lf-status" label="Status" placeholder="Choose a status" value={model.status} error={err("lf-status")}
          onChange={value => set("status", (value || "draft") as LessonStatus)}
          options={[{ value: "draft", label: "Draft (only you can see it)" }, { value: "published", label: "Published (can be assigned)" }]}/>
      </div>
    </fieldset>

    <fieldset className={styles.section}>
      <legend>Materials</legend>
      {model.materials.length === 0 && <p className={ws.empty}>Optional: add links, PDFs, videos or audio students should check first.</p>}
      {model.materials.map((r, i) => <div key={r.key} className={styles.item} role="group" aria-label={`Material ${i + 1}`}>
        <div className={styles.pair}>
          <TextField id={`lf-materials-${i}-title`} label="Title" value={r.title} onChange={e => setMaterial(i, { title: e.target.value })} error={err(`lf-materials-${i}-title`)}/>
          <SelectField id={`lf-materials-${i}-kind`} label="Type" placeholder="Type" value={r.kind}
            onChange={value => setMaterial(i, { kind: (value || "link") as MaterialKind })}
            options={materialKindSchema.options.map(k => ({ value: k, label: k.toUpperCase() }))}/>
        </div>
        <TextField id={`lf-materials-${i}-url`} label="Address (URL)" type="url" inputMode="url" placeholder="https://" value={r.url}
          onChange={e => setMaterial(i, { url: e.target.value })} error={err(`lf-materials-${i}-url`)}/>
        <Button size="inline" variant="danger" onClick={() => set("materials", model.materials.filter((_, j) => j !== i))}>
          <Icon name="trash"/>Remove material {i + 1}</Button>
      </div>)}
      <Button size="inline" variant="secondary" onClick={() => set("materials", [...model.materials, { key: key("mat"), title: "", kind: "link", url: "", description: "" }])}>
        <Icon name="plus"/>Add material</Button>
    </fieldset>

    <fieldset className={styles.section}>
      <legend>Activities</legend>
      {model.activities.length === 0 && <p className={ws.empty}>No activities yet. A lesson needs at least one before it can be published.</p>}
      {model.activities.map((a, i) => <div key={a.key} className={styles.item} role="group" aria-labelledby={`lf-act-${i}`}>
        <div className={styles.itemHead}>
          <h3 id={`lf-act-${i}`}>{i + 1}. {typeLabel[a.type]}</h3>
          <div className={styles.itemTools}>
            <Button size="inline" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move activity ${i + 1} up`}>↑</Button>
            <Button size="inline" variant="ghost" disabled={i === model.activities.length - 1} onClick={() => move(i, 1)} aria-label={`Move activity ${i + 1} down`}>↓</Button>
            <Button size="inline" variant="danger" onClick={() => set("activities", model.activities.filter((_, j) => j !== i))} aria-label={`Remove activity ${i + 1}`}><Icon name="trash"/></Button>
          </div>
        </div>
        <div className={styles.pair}>
          <TextField id={`lf-activities-${i}-title`} label="Activity title" value={a.title} onChange={e => setActivity(i, { title: e.target.value })} error={err(`lf-activities-${i}-title`)}/>
          <TextField id={`lf-activities-${i}-points`} label="Points" type="number" min={1} step={1} inputMode="numeric" value={a.points}
            onChange={e => setActivity(i, { points: e.target.value })} error={err(`lf-activities-${i}-points`)}/>
        </div>
        <TextField id={`lf-activities-${i}-instructions`} label="Instructions (optional)" value={a.instructions} onChange={e => setActivity(i, { instructions: e.target.value })}/>

        {a.type === "multiple-choice" && <>
          {a.questions.map((q, qi) => {
            const setQ = (patch: Partial<Question>) => setActivity(i, { questions: a.questions.map((x, k) => k === qi ? { ...x, ...patch } : x) });
            const options = lines(q.options);
            return <div key={q.key} className={styles.question} role="group" aria-label={`Question ${qi + 1}`}>
              <TextField id={`lf-activities-${i}-q-${qi}-prompt`} label={`Question ${qi + 1}`} value={q.prompt} onChange={e => setQ({ prompt: e.target.value })} error={err(`lf-activities-${i}-q-${qi}-prompt`)}/>
              <TextArea id={`lf-activities-${i}-q-${qi}-options`} label="Options (one per line)" rows={4} value={q.options}
                onChange={e => setQ({ options: e.target.value })} error={err(`lf-activities-${i}-q-${qi}-options`)}/>
              <SelectField id={`lf-activities-${i}-q-${qi}-correct`} label="Correct option" placeholder="Choose the correct option" value={q.correct}
                onChange={value => setQ({ correct: value })} options={options.map((text, k) => ({ value: String(k), label: text }))}/>
              {a.questions.length > 1 && <Button size="inline" variant="ghost" onClick={() => setActivity(i, { questions: a.questions.filter((_, k) => k !== qi) })}>
                <Icon name="trash"/>Remove question {qi + 1}</Button>}
            </div>;
          })}
          <Button id={`lf-activities-${i}-add`} size="inline" variant="secondary"
            onClick={() => setActivity(i, { questions: [...a.questions, { key: key("q"), prompt: "", options: "", correct: "0" }] })}>
            <Icon name="plus"/>Add question</Button>
        </>}

        {a.type === "gap-fill" && <TextArea id={`lf-activities-${i}-sentences`} label="Sentences (one per line)" rows={5} value={a.sentences}
          onChange={e => setActivity(i, { sentences: e.target.value })} error={err(`lf-activities-${i}-sentences`)}
          hint={<>Put each answer in brackets. Separate accepted alternatives with |, e.g. <code>She [went|walked] home.</code></>}/>}

        {a.type === "writing" && <>
          <TextArea id={`lf-activities-${i}-prompt`} label="Writing prompt" rows={3} value={a.prompt}
            onChange={e => setActivity(i, { prompt: e.target.value })} error={err(`lf-activities-${i}-prompt`)}/>
          <div className={styles.pair}>
            <TextField id={`lf-activities-${i}-minWords`} label="Min words" type="number" min={1} inputMode="numeric" value={a.minWords}
              onChange={e => setActivity(i, { minWords: e.target.value })} error={err(`lf-activities-${i}-minWords`)}/>
            <TextField id={`lf-activities-${i}-maxWords`} label="Max words" type="number" min={1} inputMode="numeric" value={a.maxWords}
              onChange={e => setActivity(i, { maxWords: e.target.value })} error={err(`lf-activities-${i}-maxWords`)}/>
          </div>
        </>}
      </div>)}
      <div className={styles.addRow}>
        <SelectField id="lf-new-type" label="New activity type" placeholder="Choose a type" value={newType}
          onChange={value => setNewType((value || "multiple-choice") as ActivityRow["type"])}
          options={Object.entries(typeLabel).map(([value, label]) => ({ value, label }))}/>
        <Button size="inline" variant="secondary" onClick={addActivity}><Icon name="plus"/>Add activity</Button>
      </div>
    </fieldset>
    </>}

    <div className={styles.footer}>
      {status && <Feedback tone={status.tone}>{status.text}</Feedback>}
      <Button type="submit" size="inline" pending={pending}>{pending ? "Saving…" : lesson ? "Save changes" : "Create lesson"}</Button>
    </div>
  </form>;
}
