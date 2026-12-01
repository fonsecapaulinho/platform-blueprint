import Link from "next/link";
import type { Activity, Attempt, Feedback as FeedbackEntry, Submission } from "@/shared/domain";
import { Icon } from "@/shared/ui/icon/icon";
import { Card, date } from "@/features/workspace/components/components";
import styles from "@/features/activities/activities.module.css";
import ws from "@/features/workspace/workspace.module.css";

const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export function ScoreSummary({ submission, totalPoints, awardedPoints }: {
  submission: Submission; totalPoints: number; awardedPoints: number | null;
}) {
  const scored = submission.attempts.flatMap(a => a.score ? [a.score] : []);
  const correct = scored.reduce((s, x) => s + x.correct, 0), total = scored.reduce((s, x) => s + x.total, 0);
  const score = submission.score ?? (scored.length === 0 ? null : { correct, total, percentage: total ? Math.round((correct / total) * 100) : 0 });
  const metrics = [
    { label: "Automatic score", value: score ? `${score.percentage}%` : "Not available",
      detail: score ? `${score.correct} of ${score.total} correct` : "Nothing auto-scored" },
    { label: "Teacher's grade", value: awardedPoints === null ? "Pending" : `${awardedPoints}/${totalPoints}`, detail: "points" },
    { label: "Submitted", value: submission.submittedAt ? date.format(new Date(submission.submittedAt)) : "Not yet", detail: "" },
  ];
  return <dl className={ws.summary}>{metrics.map(m => <div key={m.label}>
    <dt>{m.label}</dt><dd>{m.value}</dd>{m.detail && <dd className={ws.metricDetail}>{m.detail}</dd>}
  </div>)}</dl>;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Verdict({ correct }: { correct: boolean }) {
  return <span className={styles.verdict}><Icon name={correct ? "check" : "close"} width="16" height="16"/>{correct ? "Correct" : "Incorrect"}</span>;
}

/** Given answer next to the expected one. Writing has no answer key, so only the text is shown. */
export function AnswerReview({ activity, attempt }: { activity: Activity; attempt: Attempt | undefined }) {
  if (!attempt) return <p className={ws.empty}>No answers were saved for this activity.</p>;
  if (activity.type === "multiple-choice") return <ol className={styles.review}>{activity.questions.map(q => {
    const given = attempt.answers.find(a => a.questionId === q.id);
    const selected = given?.type === "multiple-choice" ? given.selectedOptionId : null;
    const correct = selected === q.correctOptionId;
    const text = (id: string | null) => q.options.find(o => o.id === id)?.text ?? "No answer";
    return <li key={q.id} className={styles.reviewItem} data-correct={correct}>
      <strong>{q.prompt}</strong> <Verdict correct={correct}/>
      <p>Your answer: {text(selected)}</p>
      {!correct && <p>Expected: {text(q.correctOptionId)}</p>}
    </li>;
  })}</ol>;
  if (activity.type === "gap-fill") return <ol className={styles.review}>{activity.questions.map(q => {
    const given = attempt.answers.find(a => a.questionId === q.id);
    const gaps = given?.type === "gap-fill" ? given.gaps : {};
    const results = q.gaps.map(g => ({ ...g, given: gaps[g.id] ?? "", ok: [g.answer, ...g.alternatives].some(x => same(x, gaps[g.id] ?? "")) }));
    const correct = results.every(r => r.ok);
    return <li key={q.id} className={styles.reviewItem} data-correct={correct}>
      <strong>{q.template.replace(/\{\{[^}]+\}\}/g, "____")}</strong> <Verdict correct={correct}/>
      {results.map((r, i) => <p key={r.id}>Gap {i + 1}: {r.given || "No answer"}{!r.ok && ` → expected "${r.answer}"`}</p>)}
    </li>;
  })}</ol>;
  if (activity.type === "writing") {
    const text = attempt.answers[0]?.type === "writing" ? attempt.answers[0].text : "";
    return <div className={styles.review}>
      <p className={ws.empty}>{activity.prompt}</p>
      <p className={styles.answerText}>{text || "No answer"}</p>
      <p className={ws.empty}>{words(text)} words · scored by the teacher</p>
    </div>;
  }
  return <p className={ws.empty}>This activity type cannot be reviewed yet.</p>;
}

/** Each block names its source, so an AI suggestion is never mistaken for the teacher's grade. */
export function FeedbackPanel({ entries, viewer }: { entries: FeedbackEntry[]; viewer: "student" | "teacher" }) {
  const teacher = entries.find(f => f.source === "teacher");
  const ai = entries.find(f => f.source === "ai");
  return <Card aria-labelledby="feedback-title">
    <div className={ws.panelHeading}><h2 id="feedback-title">Feedback</h2></div>
    <section className={ws.feedbackBlock} aria-labelledby="fb-teacher">
      <h3 id="fb-teacher"><Icon name="user" width="18" height="18"/> {viewer === "student" ? "From your teacher" : "Teacher review"}</h3>
      {teacher ? <><p>{teacher.comment}</p><p className={ws.empty}>{dateTime.format(new Date(teacher.createdAt))}{teacher.awardedPoints !== null ? ` · ${teacher.awardedPoints} points` : ""}</p></>
        : <p className={ws.empty}>{viewer === "student" ? "Your teacher has not reviewed this yet." : "Not reviewed yet."}</p>}
    </section>
    <section className={ws.feedbackBlock} data-source="ai" aria-labelledby="fb-ai">
      <h3 id="fb-ai"><Icon name="spark" width="18" height="18"/> AI suggestion <span className={ws.tag}>Simulated</span></h3>
      {!ai ? <p className={ws.empty}>AI feedback is not available for this submission.</p>
        : ai.state === "pending" ? <p className={ws.empty} role="status">Processing. Check back in a few minutes.</p>
        : ai.state === "failed" ? <p className={ws.empty}>AI feedback could not be generated. The teacher&apos;s review is not affected.</p>
        : <p>{ai.comment}</p>}
    </section>
  </Card>;
}

/** One attempt per activity; ?attempt= picks which one AnswerReview shows. */
export function AttemptHistory({ attempts, activities, selected, basePath }: {
  attempts: Attempt[]; activities: Activity[]; selected: string | null; basePath: string;
}) {
  return <Card aria-labelledby="attempts-title">
    <div className={ws.panelHeading}><h2 id="attempts-title">Attempts</h2></div>
    {attempts.length === 0 ? <p className={ws.empty}>No attempts yet.</p> : <ul className={`${ws.list} ${ws.attemptList}`}>
      <li><Link className={ws.row} href={basePath} aria-current={selected === null ? "page" : undefined}>
        <span className={ws.rowText}><strong>All activities</strong><small>{attempts.length} attempts</small></span></Link></li>
      {attempts.map(a => {
        const activity = activities.find(x => x.id === a.activityId);
        return <li key={a.id}><Link className={ws.row} href={`${basePath}?attempt=${a.id}`} aria-current={selected === a.id ? "page" : undefined}>
          <span className={ws.rowText}><strong>{activity?.title ?? a.activityId}</strong>
            <small>{a.score ? `${a.score.correct}/${a.score.total} correct` : "Teacher scored"} · {dateTime.format(new Date(a.submittedAt ?? a.startedAt))}</small></span>
        </Link></li>;
      })}
    </ul>}
  </Card>;
}
