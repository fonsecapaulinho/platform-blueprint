import { mockAssignmentService } from "@/features/assignments/mock-assignment-service";
import { mockFeedbackService } from "@/features/feedback/mock-feedback-service";
import { mockLessonService } from "@/features/lessons/mock-lesson-service";
import { mockStudentService } from "@/features/students/mock-student-service";
import { mockSubmissionService } from "@/features/submissions/mock-submission-service";
import { e2eService } from "./e2e-service";

/**
 * The one place a component reaches for data. Swapping a mock for a real HTTP
 * implementation is a change here and nowhere else — no component imports a
 * mock directly.
 */
const mocks = {
  students: mockStudentService,
  lessons: mockLessonService,
  assignments: mockAssignmentService,
  submissions: mockSubmissionService,
  feedback: mockFeedbackService,
};

export type Services = typeof mocks;

const endpoint = process.env.NODE_ENV === "development" ? process.env.BLUEPRINT_E2E_SERVICE_URL : undefined;
export const services: Services = endpoint ? {
  students: e2eService("students", mocks.students, endpoint),
  lessons: e2eService("lessons", mocks.lessons, endpoint),
  assignments: e2eService("assignments", mocks.assignments, endpoint),
  submissions: e2eService("submissions", mocks.submissions, endpoint),
  feedback: e2eService("feedback", mocks.feedback, endpoint),
} : mocks;
