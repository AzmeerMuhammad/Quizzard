import { mockNotify } from "./mockExtras";
import { requireMockUser } from "./mockAuth";
import {
  loadMockDb,
  makeMockError,
  mockDelay,
  nextMockId,
  saveMockDb,
} from "./mockDb";

function computeTotalMarks(questions = []) {
  return questions.reduce((sum, q) => sum + (Number(q.marks) || 1), 0);
}

function validateQuestionsForPublish(questions) {
  if (!Array.isArray(questions) || questions.length < 1) {
    throw makeMockError(
      400,
      "A quiz needs at least 1 question before publishing.",
    );
  }
  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    if (!q.text?.trim()) {
      throw makeMockError(400, `Question ${i + 1} text cannot be empty.`);
    }
    if (
      !Array.isArray(q.options) ||
      q.options.length < 2 ||
      q.options.length > 6
    ) {
      throw makeMockError(
        400,
        `Question ${i + 1} must have between 2 and 6 options.`,
      );
    }
    if (q.options.some((opt) => !opt.text?.trim())) {
      throw makeMockError(
        400,
        `All options in Question ${i + 1} must have text.`,
      );
    }
    const correctCount = q.options.filter((opt) =>
      Boolean(opt.is_correct),
    ).length;
    if (correctCount !== 1) {
      throw makeMockError(
        400,
        `Question ${i + 1} must have exactly one correct option selected.`,
      );
    }
  }
}

function normalizeQuizPayload(db, payload, existingQuiz = null) {
  const questions = (payload.questions || []).map((q, idx) => ({
    id: q.id || nextMockId(db),
    order: idx + 1,
    text: q.text.trim(),
    marks: Math.max(1, Number(q.marks) || 1),
    image:
      q.image ||
      existingQuiz?.questions.find((old) => old.id === q.id)?.image ||
      null,
    options: (q.options || []).map((opt) => ({
      id: opt.id || nextMockId(db),
      text: opt.text.trim(),
      is_correct: Boolean(opt.is_correct),
    })),
  }));

  return {
    title: payload.title?.trim() || existingQuiz?.title || "",
    subject: payload.subject?.trim() || existingQuiz?.subject || "General",
    description: payload.description?.trim() ?? existingQuiz?.description ?? "",
    duration_minutes: Math.max(1, Number(payload.duration_minutes) || 10),
    pass_percentage: Math.min(
      100,
      Math.max(1, Number(payload.pass_percentage) || 60),
    ),
    opens_at: payload.opens_at || null,
    closes_at: payload.closes_at || null,
    is_published: Boolean(payload.is_published),
    questions,
  };
}

function getStudentQuizStatus(quiz, attempt, nowMs = Date.now()) {
  if (attempt) {
    if (attempt.status === "in_progress") {
      const deadlineMs = new Date(attempt.deadline).getTime();
      if (nowMs <= deadlineMs) return "in_progress";
      return "completed";
    }
    return "completed";
  }
  if (quiz.closes_at && nowMs > new Date(quiz.closes_at).getTime()) {
    return "expired";
  }
  if (quiz.opens_at && nowMs < new Date(quiz.opens_at).getTime()) {
    return "upcoming";
  }
  return "available";
}

export async function mockGetTeacherQuizzes() {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const myQuizzes = db.quizzes
    .filter((q) => q.teacher_id === teacher.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((q) => {
      const attempts = db.attempts.filter((a) => a.quiz_id === q.id);
      return {
        id: q.id,
        title: q.title,
        subject: q.subject,
        description: q.description,
        cover_image: q.cover_image,
        difficulty: difficulty(db, q),
        duration_minutes: q.duration_minutes,
        pass_percentage: q.pass_percentage,
        opens_at: q.opens_at,
        closes_at: q.closes_at,
        is_published: q.is_published,
        question_count: q.questions.length,
        total_marks: computeTotalMarks(q.questions),
        attempt_count: attempts.length,
        created_at: q.created_at,
        updated_at: q.updated_at,
      };
    });
  return myQuizzes;
}

export async function mockGetTeacherQuiz(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const quiz = db.quizzes.find((q) => q.id === Number(quizId));
  if (!quiz) throw makeMockError(404, "Quiz not found.");
  if (quiz.teacher_id !== teacher.id) {
    throw makeMockError(403, "You can only view your own quizzes.");
  }
  const attemptCount = db.attempts.filter((a) => a.quiz_id === quiz.id).length;
  return {
    ...quiz,
    question_count: quiz.questions.length,
    total_marks: computeTotalMarks(quiz.questions),
    attempt_count: attemptCount,
  };
}

export async function mockCreateTeacherQuiz(payload) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");

  if (!payload.title?.trim()) {
    throw makeMockError(400, "Quiz title is required.", {
      title: ["Title is required."],
    });
  }
  if (!payload.subject?.trim()) {
    throw makeMockError(400, "Subject is required.", {
      subject: ["Subject is required."],
    });
  }
  validateQuestionsForPublish(payload.questions);

  const normalized = normalizeQuizPayload(db, payload);
  const now = new Date().toISOString();
  const newQuiz = {
    id: nextMockId(db),
    teacher_id: teacher.id,
    teacher_name: teacher.name,
    ...normalized,
    created_at: now,
    updated_at: now,
  };

  db.quizzes.unshift(newQuiz);
  if (newQuiz.is_published)
    db.users
      .filter((u) => u.role === "student")
      .forEach((u) =>
        mockNotify(
          db,
          u.id,
          "quiz_published",
          "New quiz: " + newQuiz.title,
          newQuiz.subject,
          `/student/quizzes/${newQuiz.id}`,
        ),
      );
  saveMockDb(db);

  return {
    ...newQuiz,
    question_count: newQuiz.questions.length,
    total_marks: computeTotalMarks(newQuiz.questions),
    attempt_count: 0,
  };
}

export async function mockUpdateTeacherQuiz(quizId, payload) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const idx = db.quizzes.findIndex((q) => q.id === Number(quizId));
  if (idx === -1) throw makeMockError(404, "Quiz not found.");

  const existing = db.quizzes[idx];
  if (existing.teacher_id !== teacher.id) {
    throw makeMockError(403, "You can only edit your own quizzes.");
  }

  if (!payload.title?.trim()) {
    throw makeMockError(400, "Quiz title is required.", {
      title: ["Title is required."],
    });
  }

  const attemptCount = db.attempts.filter(
    (a) => a.quiz_id === existing.id,
  ).length;
  const normalized = normalizeQuizPayload(db, payload, existing);

  if (attemptCount > 0) {
    for (const key of [
      "subject",
      "duration_minutes",
      "pass_percentage",
      "opens_at",
      "closes_at",
      "is_published",
    ]) {
      if (normalized[key] !== existing[key])
        throw makeMockError(
          400,
          "Only title, description and cover may change after an attempt.",
        );
    }
    // Preserve existing questions once students have attempted to keep grading integrity
    normalized.questions = existing.questions;
  } else {
    validateQuestionsForPublish(payload.questions);
  }

  const updated = {
    ...existing,
    ...normalized,
    updated_at: new Date().toISOString(),
  };
  db.quizzes[idx] = updated;
  if (updated.is_published && !existing.is_published)
    db.users
      .filter((u) => u.role === "student")
      .forEach((u) =>
        mockNotify(
          db,
          u.id,
          "quiz_published",
          "New quiz: " + updated.title,
          updated.subject,
          `/student/quizzes/${updated.id}`,
        ),
      );
  saveMockDb(db);

  return {
    ...updated,
    question_count: updated.questions.length,
    total_marks: computeTotalMarks(updated.questions),
    attempt_count: attemptCount,
  };
}

export async function mockDeleteTeacherQuiz(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const idx = db.quizzes.findIndex((q) => q.id === Number(quizId));
  if (idx === -1) throw makeMockError(404, "Quiz not found.");
  if (db.quizzes[idx].teacher_id !== teacher.id) {
    throw makeMockError(403, "You can only delete your own quizzes.");
  }

  db.quizzes.splice(idx, 1);
  db.attempts = db.attempts.filter((a) => a.quiz_id !== Number(quizId));
  saveMockDb(db);
  return { detail: "Quiz deleted." };
}

export async function mockTogglePublishQuiz(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const quiz = db.quizzes.find((q) => q.id === Number(quizId));
  if (!quiz) throw makeMockError(404, "Quiz not found.");
  if (quiz.teacher_id !== teacher.id) {
    throw makeMockError(403, "You can only publish your own quizzes.");
  }

  if (db.attempts.some((a) => a.quiz_id === quiz.id))
    throw makeMockError(400, "Publication is locked after an attempt.");
  const nextPublished = !quiz.is_published;
  if (nextPublished) {
    validateQuestionsForPublish(quiz.questions);
  }
  quiz.is_published = nextPublished;
  if (nextPublished)
    db.users
      .filter((u) => u.role === "student")
      .forEach((u) =>
        mockNotify(
          db,
          u.id,
          "quiz_published",
          "New quiz: " + quiz.title,
          quiz.subject,
          `/student/quizzes/${quiz.id}`,
        ),
      );
  quiz.updated_at = new Date().toISOString();
  saveMockDb(db);

  const attemptCount = db.attempts.filter((a) => a.quiz_id === quiz.id).length;
  return {
    ...quiz,
    question_count: quiz.questions.length,
    total_marks: computeTotalMarks(quiz.questions),
    attempt_count: attemptCount,
  };
}

export async function mockGetStudentQuizzes({
  search = "",
  subject = "",
} = {}) {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const nowMs = Date.now();

  let list = db.quizzes.filter((q) => q.is_published);

  if (search.trim()) {
    const term = search.trim().toLowerCase();
    list = list.filter(
      (q) =>
        q.title.toLowerCase().includes(term) ||
        q.subject.toLowerCase().includes(term) ||
        (q.description || "").toLowerCase().includes(term),
    );
  }
  if (subject && subject !== "All") {
    list = list.filter((q) => q.subject === subject);
  }

  return list
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((quiz) => {
      const attempt = db.attempts.find(
        (a) => a.quiz_id === quiz.id && a.student_id === student.id,
      );
      return {
        id: quiz.id,
        title: quiz.title,
        subject: quiz.subject,
        description: quiz.description,
        cover_image: quiz.cover_image,
        difficulty: difficulty(db, quiz),
        duration_minutes: quiz.duration_minutes,
        pass_percentage: quiz.pass_percentage,
        opens_at: quiz.opens_at,
        closes_at: quiz.closes_at,
        teacher_name: quiz.teacher_name,
        question_count: quiz.questions.length,
        total_marks: computeTotalMarks(quiz.questions),
        created_at: quiz.created_at,
        my_status: getStudentQuizStatus(quiz, attempt, nowMs),
        my_attempt_id: attempt ? attempt.id : null,
      };
    });
}

export async function mockGetStudentQuizDetail(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const quiz = db.quizzes.find(
    (q) => q.id === Number(quizId) && q.is_published,
  );
  if (!quiz) throw makeMockError(404, "Quiz not found.");

  const attempt = db.attempts.find(
    (a) => a.quiz_id === quiz.id && a.student_id === student.id,
  );
  return {
    id: quiz.id,
    title: quiz.title,
    subject: quiz.subject,
    description: quiz.description,
    cover_image: quiz.cover_image,
    difficulty: difficulty(db, quiz),
    duration_minutes: quiz.duration_minutes,
    pass_percentage: quiz.pass_percentage,
    opens_at: quiz.opens_at,
    closes_at: quiz.closes_at,
    teacher_name: quiz.teacher_name,
    question_count: quiz.questions.length,
    total_marks: computeTotalMarks(quiz.questions),
    my_status: getStudentQuizStatus(quiz, attempt),
    my_attempt_id: attempt ? attempt.id : null,
  };
}

function difficulty(db, quiz) {
  const results = db.attempts.filter(
    (a) => a.quiz_id === quiz.id && a.status !== "in_progress",
  );
  if (results.length < 3) return "New";
  const avg =
    results.reduce(
      (sum, a) => sum + (a.total_marks ? (100 * a.score) / a.total_marks : 0),
      0,
    ) / results.length;
  return avg >= 70 ? "Easy" : avg >= 40 ? "Medium" : "Hard";
}
