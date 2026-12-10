// Tests exercise the actual API adapters and offline demo without a browser host.
import assert from "node:assert/strict";
import { createServer } from "vite";
const store = new Map();
globalThis.localStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};
globalThis.window = { dispatchEvent: () => {} };
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
});
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}
try {
  const client = await server.ssrLoadModule("/src/api/client.js");
  const auth = await server.ssrLoadModule("/src/api/mock/mockAuth.js");
  const quizzes = await server.ssrLoadModule("/src/api/mock/mockQuiz.js");
  const attempts = await server.ssrLoadModule("/src/api/mock/mockAttempt.js");
  const extras = await server.ssrLoadModule("/src/api/mock/mockExtras.js");
  const csv = await server.ssrLoadModule("/src/utils/csv.js");
  const dbmod = await server.ssrLoadModule("/src/api/mock/mockDb.js");
  dbmod.resetMockDb();
  const result = await auth.mockRegister({
    name: "Test Student",
    email: "test@example.com",
    password: "password123",
    role: "student",
  });
  check(!result.token, "Registration must not issue a token.");
  await assert.rejects(
    () =>
      auth.mockLogin({ email: "test@example.com", password: "password123" }),
    (error) => error.code === "email_not_verified",
  );
  checks++;
  await extras.mockExtra("verify", { token: "mock:test@example.com" });
  let session = await auth.mockLogin({
    email: "maya@quizzard.edu",
    password: "password123",
  });
  client.setStoredAuth(session.token, session.user);
  const quiz = await quizzes.mockCreateTeacherQuiz({
    title: "Test quiz",
    subject: "Testing",
    duration_minutes: 1,
    pass_percentage: 50,
    is_published: true,
    questions: [
      {
        text: "Correct?",
        marks: 2,
        options: [
          { text: "Yes", is_correct: true },
          { text: "No", is_correct: false },
        ],
      },
    ],
  });
  check(quiz.questions.length === 1, "Teacher creation works.");
  session = await auth.mockLogin({
    email: "test@example.com",
    password: "password123",
  });
  client.setStoredAuth(session.token, session.user);
  check(
    (await extras.mockExtra("unread")).count === 1,
    "Publish must notify students.",
  );
  const recommendations = await extras.mockExtra("recommendations");
  check(
    recommendations.recommended_quizzes.some((q) => q.id === quiz.id),
    "New quiz recommended.",
  );
  const attempt = await attempts.mockStartAttempt(quiz.id);
  check(
    !JSON.stringify(attempt.questions).includes("is_correct"),
    "Active attempt must hide answers.",
  );
  check(
    (await attempts.mockStartAttempt(quiz.id)).id === attempt.id,
    "Resume returns same attempt.",
  );
  const question = quiz.questions[0];
  await attempts.mockSaveAnswer(attempt.id, {
    question_id: question.id,
    selected_option_id: question.options[0].id,
  });
  check(
    (await attempts.mockGetAttempt(attempt.id)).saved_answers.length === 1,
    "Saved answer restored.",
  );
  const summary = await attempts.mockSubmitAttempt(attempt.id);
  check(summary.score === 2, "Grading is correct.");
  check(
    (await attempts.mockSubmitAttempt(attempt.id)).score === 2,
    "Submit is idempotent.",
  );
  await assert.rejects(
    () => attempts.mockStartAttempt(quiz.id),
    (error) => error.response.status === 409,
  );
  checks++;
  check(
    !(await extras.mockExtra("recommendations")).recommended_quizzes.some(
      (q) => q.id === quiz.id,
    ),
    "Attempted quizzes excluded.",
  );
  session = await auth.mockLogin({
    email: "maya@quizzard.edu",
    password: "password123",
  });
  client.setStoredAuth(session.token, session.user);
  check(
    (await extras.mockExtra("unread")).count === 1,
    "Teacher notified on submission.",
  );
  await extras.mockExtra("readAll");
  check((await extras.mockExtra("unread")).count === 0, "Mark all read works.");
  const rows = csv.parseCsv(
    '\uFEFFquestion,option_a,option_b,option_c,option_d,correct,marks\r\n"Quoted, question",Yes,No,,,A,2\r\n',
  );
  check(
    rows[0].question === "Quoted, question" && !rows[0].error,
    "CSV supports BOM/CRLF/quoted commas.",
  );
  check(
    Boolean(
      csv.parseCsv(
        "question,option_a,option_b,option_c,option_d,correct,marks\nBad,Yes,No,,,D,0",
      )[0].error,
    ),
    "Invalid CSV rejected.",
  );
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  await client.default.post("/test/", { hello: "world" });
  check(
    captured.options.headers.Authorization === `Token ${session.token}`,
    "Fetch attaches token.",
  );
  check(
    captured.options.headers["Content-Type"] === "application/json",
    "JSON content type set.",
  );
  const body = new FormData();
  body.set("file", new Blob(["data"]), "data.csv");
  await client.default.post("/test/", body);
  check(
    !captured.options.headers["Content-Type"],
    "Multipart boundary belongs to the browser.",
  );
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ detail: "Invalid token." }), { status: 401 });
  await assert.rejects(
    () => client.default.get("/test/"),
    (error) => error.status === 401,
  );
  checks++;
  check(client.getStoredToken() === null, "401 clears auth state.");
  delete globalThis.window;
  const React = await import("react");
  const { renderToString } = await import("react-dom/server");
  const { StaticRouter } = await import("react-router-dom");
  const { AuthContext, ToastContext } = await server.ssrLoadModule(
    "/src/context/contexts.js",
  );
  const pageNames = [
    "public/Landing",
    "public/Login",
    "public/Register",
    "public/CheckInbox",
    "public/VerifyEmail",
    "public/NotFound",
    "shared/Profile",
    "shared/Notifications",
    "student/StudentDashboard",
    "student/BrowseQuizzes",
    "student/QuizInstructions",
    "student/TakeQuiz",
    "student/ResultPage",
    "student/MyResults",
    "teacher/TeacherDashboard",
    "teacher/MyQuizzes",
    "teacher/QuizBuilder",
    "teacher/QuizAnalytics",
  ];
  // Server rendering catches render-time errors; effects and layouts need a browser.
  for (const pageName of pageNames) {
    const { default: Page } = await server.ssrLoadModule(
      "/src/pages/" + pageName + ".jsx",
    );
    const user = {
      id: 1,
      name: "Test User",
      email: "test@example.com",
      role: pageName.startsWith("teacher/") ? "teacher" : "student",
    };
    const tree = React.createElement(
      StaticRouter,
      { location: "/" },
      React.createElement(
        AuthContext.Provider,
        {
          value: {
            user,
            isAuthenticated: true,
            refreshUser: async () => {},
            logout: async () => {},
          },
        },
        React.createElement(
          ToastContext.Provider,
          { value: { showToast: () => {} } },
          React.createElement(Page),
        ),
      ),
    );
    check(renderToString(tree).length > 0, "Page render: " + pageName);
  }
  const { default: Card } = await server.ssrLoadModule(
    "/src/components/ui/Card.jsx",
  );
  const compactCard = renderToString(
    React.createElement(Card, { className: "p-0" }, "Content"),
  );
  check(
    !compactCard.includes("p-4"),
    "Caller padding must override the Card default.",
  );
  const { default: QuizCard } = await server.ssrLoadModule(
    "/src/components/quiz/QuizCard.jsx",
  );
  for (const [status, path] of [
    ["available", "/student/quizzes/7"],
    ["in_progress", "/student/attempt/9"],
    ["completed", "/student/results/9"],
    ["expired", "/student/quizzes/7"],
    ["upcoming", "/student/quizzes/7"],
  ]) {
    const markup = renderToString(
      React.createElement(
        StaticRouter,
        { location: "/student" },
        React.createElement(QuizCard, {
          quiz: {
            id: 7,
            title: "A long quiz title that must wrap inside its card",
            subject: "Computer science",
            my_status: status,
            my_attempt_id: 9,
            question_count: 4,
            duration_minutes: 10,
            total_marks: 4,
            teacher_name: "Teacher",
          },
          reason: "A subject to explore",
        }),
      ),
    );
    check(
      markup.includes(`href="${path}"`),
      "Card action routes correctly for " + status,
    );
    check(
      markup.includes("quiz-card-reason") && !markup.includes("h-100"),
      "Recommendations stay inside an intrinsic-height card: " + status,
    );
  }
  console.log(`${checks} frontend adapter/mock/render checks passed.`);
} finally {
  await server.close();
}
