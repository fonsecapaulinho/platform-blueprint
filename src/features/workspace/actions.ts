"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole, requireSession } from "@/features/session/demo-session";
import { services } from "@/shared/data/services";
import { isServiceError } from "@/shared/data/mock-transport";
import { assignmentDraftSchema, cefrLevelSchema, lessonDraftSchema, type Answer, type LessonDraft } from "@/shared/domain";

export type ActionResult = {
  ok: boolean; message: string; fieldErrors?: Record<string, string>;
  /** Echoed back so a form can restore what was typed after React resets it. */
  values?: Record<string, string>;
};
const idle: ActionResult = { ok: false, message: "" };

function failure(error: unknown, fallback: string): ActionResult {
  if (isServiceError(error) && error.message) return { ok: false, message: error.message };
  return { ok: false, message: fallback };
}

export async function assignLesson(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { user } = await requireRole("teacher");
  const dueDate = String(form.get("dueAt") ?? "");
  const parsed = assignmentDraftSchema.safeParse({
    lessonId: String(form.get("lessonId") ?? ""),
    studentIds: form.getAll("studentIds").map(String),
    dueAt: dueDate ? new Date(`${dueDate}T23:59:00.000Z`).toISOString() : null,
  });
  if (!parsed.success) return { ok: false, message: "Choose a lesson and at least one student." };
  try {
    const created = await services.assignments.assign(user.id, parsed.data);
    revalidatePath("/", "layout");
    return { ok: true, message: `Lesson assigned to ${created.length} ${created.length === 1 ? "student" : "students"}.` };
  } catch (error) {
    return failure(error, "The lesson could not be assigned. Try again.");
  }
}

export async function duplicateLesson(form: FormData) {
  await requireRole("teacher");
  const source = await services.lessons.get(String(form.get("lessonId")));
  const existing = new Set((await services.lessons.list()).map(l => l.title.toLowerCase()));
  let title = `${source.title} (copy)`;
  for (let n = 2; existing.has(title.toLowerCase()); n += 1) title = `${source.title} (copy ${n})`;
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = source;
  const copy = await services.lessons.create({ ...rest, title, status: "draft" });
  revalidatePath("/library");
  redirect(`/library/${copy.id}/edit?duplicated=1`);
}

export async function createStudent(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { user } = await requireRole("teacher");
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const level = cefrLevelSchema.safeParse(form.get("level"));
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Enter the student's full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (!level.success) fieldErrors.level = "Choose an English level.";
  const values = { name, email, level: String(form.get("level") ?? "") };
  if (Object.keys(fieldErrors).length > 0 || !level.success) return { ok: false, message: "Check the highlighted fields.", fieldErrors, values };
  try {
    const student = await services.students.create(user.id, { name, email, level: level.data, teacherId: user.id });
    revalidatePath("/students");
    revalidatePath("/dashboard");
    return { ok: true, message: `${student.name} was added. No invitation email was sent because this is a demo.` };
  } catch (error) {
    if (isServiceError(error) && error.code === "conflict") return { ok: false, message: "Check the highlighted fields.", fieldErrors: { email: "A student with this email already exists." }, values };
    return { ...failure(error, "The student could not be added. Try again."), values };
  }
}

export async function saveLesson(lessonId: string | null, draft: LessonDraft): Promise<ActionResult & { id?: string }> {
  const { user } = await requireRole("teacher");
  const parsed = lessonDraftSchema.safeParse({ ...draft, authorId: user.id });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, message: "Check the highlighted fields.", fieldErrors };
  }
  try {
    const lesson = lessonId ? await services.lessons.update(lessonId, parsed.data) : await services.lessons.create(parsed.data);
    revalidatePath("/library");
    revalidatePath("/dashboard");
    return { ok: true, message: lessonId ? "Lesson saved." : "Lesson created.", id: lesson.id };
  } catch (error) {
    if (isServiceError(error) && error.code === "conflict") return { ok: false, message: "Check the highlighted fields.", fieldErrors: { title: "A lesson with this title already exists." } };
    return failure(error, "The lesson could not be saved. Try again.");
  }
}

export async function submitAssignment(assignmentId: string, attempts: { activityId: string; answers: Answer[] }[]): Promise<ActionResult & { submissionId?: string }> {
  const { user } = await requireRole("student");
  try {
    const assignment = await services.assignments.get(assignmentId);
    if (assignment.studentId !== user.id) return { ok: false, message: "This assignment belongs to another student." };
    for (const attempt of attempts) await services.submissions.saveAttempt(assignmentId, attempt);
    const submission = await services.submissions.submit(assignmentId);
    revalidatePath("/", "layout");
    return { ok: true, message: "Your answers were submitted.", submissionId: submission.id };
  } catch (error) {
    if (isServiceError(error) && error.code === "conflict") return { ok: false, message: "This assignment was already submitted." };
    return failure(error, "Your answers could not be submitted. They are still here. Try again.");
  }
}

export async function saveReview(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { user } = await requireRole("teacher");
  const comment = String(form.get("comment") ?? "").trim();
  const pointsRaw = String(form.get("awardedPoints") ?? "").trim();
  const max = Number(form.get("maxPoints") ?? 0);
  const fieldErrors: Record<string, string> = {};
  if (comment.length < 10) fieldErrors.comment = "Write at least 10 characters of feedback.";
  const points = pointsRaw === "" ? null : Number(pointsRaw);
  if (points !== null && (!Number.isInteger(points) || points < 0 || points > max)) fieldErrors.awardedPoints = `Enter a whole number from 0 to ${max}.`;
  const values = { comment, awardedPoints: pointsRaw };
  if (Object.keys(fieldErrors).length > 0) return { ok: false, message: "Check the highlighted fields.", fieldErrors, values };
  const submissionId = String(form.get("submissionId"));
  try {
    await services.feedback.save(submissionId, user.id, { comment, awardedPoints: points });
    revalidatePath("/", "layout");
    return { ok: true, message: "Feedback saved. The student can see it now.", values };
  } catch (error) {
    if (isServiceError(error) && error.code === "conflict") return { ok: false, message: "This submission has not been handed in yet.", values };
    return { ...failure(error, "The feedback could not be saved. Try again."), values };
  }
}
