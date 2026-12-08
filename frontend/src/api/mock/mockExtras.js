import { loadMockDb, saveMockDb, nextMockId, makeMockError } from "./mockDb";
import { requireMockUser } from "./mockAuth";
import { mockGetStudentQuizzes } from "./mockQuiz";
import { parseCsv } from "../../utils/csv";

export function mockNotify(db, userId, type, title, message, link) {
  db.notifications ||= [];
  db.notifications.unshift({
    id: nextMockId(db),
    user: userId,
    type,
    title,
    message,
    link,
    is_read: false,
    created_at: new Date().toISOString(),
  });
}

export async function mockExtra(action, args = {}) {
  const db = loadMockDb();
  if (action === "verify") {
    const email = String(args.token || "").replace(/^mock:/, "");
    const user = db.users.find((u) => u.email === email);
    if (!user || !String(args.token).startsWith("mock:"))
      throw makeMockError(400, "Invalid verification link.");
    user.email_verified = true;
    saveMockDb(db);
    return { detail: "Email verified." };
  }
  if (action === "resend")
    return { detail: "If verification is needed, an email has been sent." };
  const user = requireMockUser(db);
  db.notifications ||= [];
  const mine = () =>
    db.notifications.filter((n) => n.user === user.id).slice(0, 200);
  if (action === "notifications")
    return mine()
      .filter((n) => !args.unread || !n.is_read)
      .slice(0, 50);
  if (action === "unread")
    return { count: mine().filter((n) => !n.is_read).length };
  if (action === "read" || action === "readAll") {
    const items = mine().filter(
      (n) => action === "readAll" || n.id === args.id,
    );
    if (!items.length && action === "read")
      throw makeMockError(404, "Notification not found.");
    items.forEach((n) => {
      n.is_read = true;
    });
    saveMockDb(db);
    return { detail: "Marked as read." };
  }
  if (action === "profile") {
    user.name = args.name.trim();
    if (!user.name) throw makeMockError(400, "Name is required.");
    saveMockDb(db);
    return { ...user, password: undefined };
  }
  if (action === "image") {
    let obj, key;
    if (args.path === "/auth/avatar/") {
      obj = user;
      key = "avatar";
    } else {
      requireMockUser(db, "teacher");
      const id = Number(args.path.match(/\/(\d+)\//)?.[1]);
      if (args.path.includes("/questions/")) {
        const quiz = db.quizzes.find(
          (q) =>
            q.teacher_id === user.id && q.questions.some((v) => v.id === id),
        );
        if (quiz && db.attempts.some((a) => a.quiz_id === quiz.id))
          throw makeMockError(400, "Questions are locked after attempts.");
        obj = quiz?.questions.find((q) => q.id === id);
        key = "image";
      } else {
        obj = db.quizzes.find((q) => q.id === id && q.teacher_id === user.id);
        key = "cover_image";
      }
    }
    if (!obj) throw makeMockError(404, "Not found.");
    let value = null;
    if (args.file) {
      if (
        args.file.size > 2097152 ||
        !["image/jpeg", "image/png", "image/webp"].includes(args.file.type)
      )
        throw makeMockError(400, "Choose a JPEG, PNG or WebP under 2 MB.");
      value = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(args.file);
      });
    }
    obj[key] = value;
    saveMockDb(db);
    return { [key]: value };
  }
  if (action === "csv") {
    requireMockUser(db, "teacher");
    const quiz = db.quizzes.find(
      (q) => q.id === Number(args.id) && q.teacher_id === user.id,
    );
    if (!quiz) throw makeMockError(404, "Quiz not found.");
    if (db.attempts.some((a) => a.quiz_id === quiz.id))
      throw makeMockError(400, "Questions are locked after attempts.");
    const rows = parseCsv(await args.file.text());
    if (rows.some((r) => r.error))
      throw makeMockError(400, "CSV contains invalid rows.");
    rows.forEach((row) =>
      quiz.questions.push({
        id: nextMockId(db),
        order: quiz.questions.length + 1,
        text: row.question,
        marks: Number(row.marks),
        options: "abcd"
          .split("")
          .map((l) => ({
            id: nextMockId(db),
            text: row["option_" + l],
            is_correct: row.correct.toLowerCase() === l,
          }))
          .filter((o) => o.text),
      }),
    );
    saveMockDb(db);
    return { created_count: rows.length };
  }
  if (action === "generate") {
    requireMockUser(db, "teacher");
    return {
      questions: Array.from({ length: args.count }, (_, i) => ({
        question: `Demo draft ${i + 1}: Which statement describes ${args.topic}?`,
        options: [
          "Review and replace this sample answer",
          "An alternative answer",
          "Another alternative",
        ],
        correct_index: 0,
        marks: 1,
      })),
    };
  }
  if (action === "recommendations") {
    requireMockUser(db, "student");
    const history = db.attempts.filter(
      (a) => a.student_id === user.id && a.status !== "in_progress",
    );
    const subjects = {};
    history.forEach((a) => {
      const subject = db.quizzes.find((q) => q.id === a.quiz_id)?.subject;
      if (subject)
        (subjects[subject] ||= []).push(
          a.total_marks ? (a.score / a.total_marks) * 100 : 0,
        );
    });
    const focus_areas = Object.entries(subjects)
      .map(([subject, values]) => ({
        subject,
        average_percentage: values.reduce((a, b) => a + b, 0) / values.length,
      }))
      .sort((a, b) => a.average_percentage - b.average_percentage);
    const quizzes = (await mockGetStudentQuizzes()).filter(
      (q) => q.my_status === "available",
    );
    const recommended_quizzes = quizzes
      .map((q) => {
        const avg = focus_areas.find(
          (a) => a.subject === q.subject,
        )?.average_percentage;
        let score = avg === undefined ? 2 : avg < q.pass_percentage ? 3 : 0;
        let reason =
          avg === undefined
            ? "New subject to explore"
            : avg < q.pass_percentage
              ? `You scored ${Math.round(avg)}% in ${q.subject}`
              : "Keep practising";
        if (Date.now() - new Date(q.created_at) < 604800000) {
          score++;
          reason += "; Recently added";
        }
        return { ...q, reason, score: history.length ? score : 0 };
      })
      .sort(
        (a, b) =>
          b.score - a.score || new Date(b.created_at) - new Date(a.created_at),
      )
      .slice(0, 6);
    return { focus_areas, recommended_quizzes };
  }
  throw new Error("Unknown mock action.");
}
