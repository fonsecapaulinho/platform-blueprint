import http from "node:http";
import { loadTs } from "../tests/helpers/load-ts.mjs";

export async function startMockServer() {
  process.env.NEXT_PUBLIC_MOCK_LATENCY_MS = "0";
  const fixtures = loadTs("src/shared/data/fixtures.ts");
  const { ServiceError } = loadTs("src/shared/data/mock-transport.ts");
  const services = {
    students: loadTs("src/features/students/mock-student-service.ts").mockStudentService,
    lessons: loadTs("src/features/lessons/mock-lesson-service.ts").mockLessonService,
    assignments: loadTs("src/features/assignments/mock-assignment-service.ts").mockAssignmentService,
    submissions: loadTs("src/features/submissions/mock-submission-service.ts").mockSubmissionService,
    feedback: loadTs("src/features/feedback/mock-feedback-service.ts").mockFeedbackService,
  };
  const names = ["students", "lessons", "assignments", "submissions", "feedback"];
  const initial = Object.fromEntries(names.map(name => [name, structuredClone(fixtures[name])]));
  let failure = null;
  const server = http.createServer(async (req, res) => {
    try {
      if (req.method !== "POST" || req.url !== "/") throw new Error("Invalid mock request.");
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 1024 * 1024) throw new Error("Mock request too large.");
      }
      const { service, method, args } = JSON.parse(body);
      if (!Object.hasOwn(services, service) || !Object.hasOwn(services[service], method) || !Array.isArray(args)) {
        throw new Error("Unknown mock service method.");
      }
      if (failure === `${service}.${method}`) {
        failure = null;
        throw new ServiceError("unavailable", "The mock service is unavailable. Try again.");
      }
      const value = await services[service][method](...args);
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ok: true, value }));
    } catch (error) {
      if (error instanceof ServiceError) {
        res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ok: false, code: error.code, message: error.message }));
      } else {
        console.error("E2E mock server error:", error);
        res.writeHead(500).end("E2E mock server error");
      }
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(3103, "127.0.0.1", resolve);
  });
  return {
    reset() {
      for (const name of names) fixtures[name].splice(0, fixtures[name].length, ...structuredClone(initial[name]));
      failure = null;
      return null;
    },
    failNext(method) {
      if (method !== "submissions.saveAttempt" && method !== "submissions.submit") throw new Error("Unsupported failure injection.");
      failure = method;
      return null;
    },
    getFeedback(id) {
      return services.feedback.getForSubmission(id);
    },
  };
}
