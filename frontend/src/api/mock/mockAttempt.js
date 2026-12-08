import { mockNotify } from "./mockExtras";
import { requireMockUser } from "./mockAuth";
import {
  loadMockDb,
  makeMockError,
  mockDelay,
  nextMockId,
  saveMockDb,
} from "./mockDb";

const GRACE_MS = 5000;

function stripCorrectFlags(questions) {
  return questions.map((q) => ({
    id: q.id,
    order: q.order,
    text: q.text,
    marks: q.marks,
    image: q.image,
    options: q.options.map((opt) => ({
      id: opt.id,
      text: opt.text,
    })),
  }));
}

function gradeAttemptInPlace(db, quiz, attempt, isLate = false) {
  let score = 0;
  let totalMarks = 0;

  const gradedAnswers = quiz.questions.map((q) => {
    totalMarks += Number(q.marks) || 1;
    const existing = attempt.answers.find((a) => a.question_id === q.id);
    const selectedOpt = existing
      ? q.options.find((opt) => opt.id === existing.selected_option_id)
      : null;
    const isCorrect = Boolean(selectedOpt?.is_correct);
    if (isCorrect) {
      score += Number(q.marks) || 1;
    }
    return {
      question_id: q.id,
      selected_option_id: existing ? existing.selected_option_id : null,
      is_correct: isCorrect,
    };
  });

  mockNotify(
    db,
    quiz.teacher_id,
    "attempt_submitted",
    "Quiz submitted: " + quiz.title,
    `Score: ${score}/${totalMarks}`,
    `/teacher/quizzes/${quiz.id}/analytics`,
  );
  if (isLate)
    mockNotify(
      db,
      attempt.student_id,
      "attempt_expired",
      "Time ran out on " + quiz.title,
      "Your saved answers have been graded.",
      `/student/results/${attempt.id}`,
    );
  attempt.answers = gradedAnswers;
  attempt.score = score;
  attempt.total_marks = totalMarks;
  attempt.status = isLate ? "expired" : "submitted";
  attempt.submitted_late = isLate;
  attempt.submitted_at = attempt.submitted_at || new Date().toISOString();
}

function lazyExpireIfNeeded(db, attempt) {
  if (attempt.status !== "in_progress") return false;
  const deadlineMs = new Date(attempt.deadline).getTime();
  if (Date.now() > deadlineMs + GRACE_MS) {
    const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
    if (quiz) {
      gradeAttemptInPlace(db, quiz, attempt, true);
      saveMockDb(db);
      return true;
    }
  }
  return false;
}

function buildResultSummary(quiz, attempt) {
  const percentage =
    attempt.total_marks > 0
      ? Math.round((attempt.score / attempt.total_marks) * 100)
      : 0;
  const startedMs = new Date(attempt.started_at).getTime();
  const submittedMs = new Date(attempt.submitted_at).getTime();
  const timeTakenSeconds = Math.max(
    1,
    Math.round((submittedMs - startedMs) / 1000),
  );
  return {
    id: attempt.id,
    quiz: quiz.id,
    quiz_title: quiz.title,
    subject: quiz.subject,
    score: attempt.score,
    total_marks: attempt.total_marks,
    percentage,
    passed: percentage >= quiz.pass_percentage,
    pass_percentage: quiz.pass_percentage,
    status: attempt.status,
    started_at: attempt.started_at,
    submitted_at: attempt.submitted_at,
    time_taken_seconds: timeTakenSeconds,
    submitted_late: Boolean(attempt.submitted_late),
  };
}

export async function mockStartAttempt(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const quiz = db.quizzes.find(
    (q) => q.id === Number(quizId) && q.is_published,
  );
  if (!quiz) throw makeMockError(404, "Published quiz not found.");

  const nowMs = Date.now();
  if (quiz.opens_at && nowMs < new Date(quiz.opens_at).getTime()) {
    throw makeMockError(400, "This quiz has not opened yet.");
  }
  if (quiz.closes_at && nowMs > new Date(quiz.closes_at).getTime()) {
    throw makeMockError(400, "This quiz window has closed.");
  }

  const existing = db.attempts.find(
    (a) => a.student_id === student.id && a.quiz_id === quiz.id,
  );
  if (existing) {
    lazyExpireIfNeeded(db, existing);
    if (existing.status === "in_progress") {
      return {
        id: existing.id,
        quiz: quiz.id,
        quiz_title: quiz.title,
        duration_minutes: quiz.duration_minutes,
        started_at: existing.started_at,
        deadline: existing.deadline,
        server_time: new Date().toISOString(),
        status: existing.status,
        questions: stripCorrectFlags(quiz.questions),
        saved_answers: existing.answers.map((a) => ({
          question_id: a.question_id,
          selected_option_id: a.selected_option_id,
        })),
      };
    }
    throw makeMockError(409, "You have already attempted this quiz.");
  }

  const durationDeadlineMs = nowMs + quiz.duration_minutes * 60 * 1000;
  const closesAtMs = quiz.closes_at
    ? new Date(quiz.closes_at).getTime()
    : Infinity;
  const finalDeadline = new Date(
    Math.min(durationDeadlineMs, closesAtMs),
  ).toISOString();

  const attempt = {
    id: nextMockId(db),
    student_id: student.id,
    quiz_id: quiz.id,
    started_at: new Date(nowMs).toISOString(),
    deadline: finalDeadline,
    submitted_at: null,
    score: null,
    total_marks: null,
    status: "in_progress",
    submitted_late: false,
    answers: [],
  };
  db.attempts.push(attempt);
  saveMockDb(db);

  return {
    id: attempt.id,
    quiz: quiz.id,
    quiz_title: quiz.title,
    duration_minutes: quiz.duration_minutes,
    started_at: attempt.started_at,
    deadline: attempt.deadline,
    server_time: new Date().toISOString(),
    status: attempt.status,
    questions: stripCorrectFlags(quiz.questions),
    saved_answers: [],
  };
}

export async function mockGetAttempt(attemptId) {
  await mockDelay(100);
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const attempt = db.attempts.find((a) => a.id === Number(attemptId));
  if (!attempt) throw makeMockError(404, "Attempt not found.");
  if (attempt.student_id !== student.id) {
    throw makeMockError(403, "You can only view your own attempts.");
  }

  lazyExpireIfNeeded(db, attempt);
  const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
  if (!quiz) throw makeMockError(404, "Quiz not found.");

  return {
    id: attempt.id,
    quiz: quiz.id,
    quiz_title: quiz.title,
    duration_minutes: quiz.duration_minutes,
    started_at: attempt.started_at,
    deadline: attempt.deadline,
    server_time: new Date().toISOString(),
    status: attempt.status,
    questions: stripCorrectFlags(quiz.questions),
    saved_answers: attempt.answers.map((a) => ({
      question_id: a.question_id,
      selected_option_id: a.selected_option_id,
    })),
  };
}

export async function mockSaveAnswer(
  attemptId,
  { question_id, selected_option_id },
) {
  await mockDelay(60);
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const attempt = db.attempts.find((a) => a.id === Number(attemptId));
  if (!attempt) throw makeMockError(404, "Attempt not found.");
  if (attempt.student_id !== student.id) {
    throw makeMockError(403, "Forbidden.");
  }
  if (attempt.status !== "in_progress") {
    throw makeMockError(400, "This attempt is already closed.");
  }
  if (Date.now() > new Date(attempt.deadline).getTime() + GRACE_MS) {
    lazyExpireIfNeeded(db, attempt);
    throw makeMockError(400, "Time has expired for this attempt.");
  }

  const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
  const question = quiz?.questions.find((q) => q.id === Number(question_id));
  if (!question)
    throw makeMockError(400, "Question does not belong to this quiz.");
  const option = question.options.find(
    (opt) => opt.id === Number(selected_option_id),
  );
  if (!option)
    throw makeMockError(400, "Option does not belong to this question.");

  const idx = attempt.answers.findIndex((a) => a.question_id === question.id);
  if (idx >= 0) {
    attempt.answers[idx].selected_option_id = option.id;
  } else {
    attempt.answers.push({
      question_id: question.id,
      selected_option_id: option.id,
      is_correct: null,
    });
  }
  saveMockDb(db);

  return { question_id: question.id, selected_option_id: option.id };
}

export async function mockSubmitAttempt(attemptId) {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const attempt = db.attempts.find((a) => a.id === Number(attemptId));
  if (!attempt) throw makeMockError(404, "Attempt not found.");
  if (attempt.student_id !== student.id) {
    throw makeMockError(403, "Forbidden.");
  }

  const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
  if (!quiz) throw makeMockError(404, "Quiz not found.");

  if (attempt.status !== "in_progress") {
    return buildResultSummary(quiz, attempt);
  }

  const isLate = Date.now() > new Date(attempt.deadline).getTime() + GRACE_MS;
  gradeAttemptInPlace(db, quiz, attempt, isLate);
  saveMockDb(db);

  return buildResultSummary(quiz, attempt);
}

export async function mockGetAttemptResult(attemptId) {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");
  const attempt = db.attempts.find((a) => a.id === Number(attemptId));
  if (!attempt) throw makeMockError(404, "Attempt not found.");
  if (attempt.student_id !== student.id) {
    throw makeMockError(403, "You can only view your own results.");
  }

  lazyExpireIfNeeded(db, attempt);
  if (attempt.status === "in_progress") {
    throw makeMockError(
      400,
      "Submit the quiz first to view your result review.",
    );
  }

  const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
  if (!quiz) throw makeMockError(404, "Quiz not found.");

  const summary = buildResultSummary(quiz, attempt);
  const questions = quiz.questions.map((q) => {
    const ans = attempt.answers.find((a) => a.question_id === q.id);
    const correctOpt = q.options.find((o) => o.is_correct);
    return {
      id: q.id,
      order: q.order,
      text: q.text,
      marks: q.marks,
      selected_option_id: ans?.selected_option_id ?? null,
      correct_option_id: correctOpt?.id ?? null,
      is_correct: Boolean(ans?.is_correct),
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
        is_correct: Boolean(o.is_correct),
      })),
    };
  });

  return { ...summary, questions };
}

export async function mockGetMyAttempts() {
  await mockDelay();
  const db = loadMockDb();
  const student = requireMockUser(db, "student");

  let changed = false;
  const mine = db.attempts.filter((a) => a.student_id === student.id);
  mine.forEach((a) => {
    if (lazyExpireIfNeeded(db, a)) changed = true;
  });
  if (changed) saveMockDb(db);

  return mine
    .sort((a, b) => new Date(b.started_at) - new Date(a.started_at))
    .map((attempt) => {
      const quiz = db.quizzes.find((q) => q.id === attempt.quiz_id);
      if (!quiz) return null;
      if (attempt.status === "in_progress") {
        return {
          id: attempt.id,
          quiz_id: quiz.id,
          quiz_title: quiz.title,
          subject: quiz.subject,
          score: null,
          total_marks: null,
          percentage: null,
          passed: null,
          status: attempt.status,
          started_at: attempt.started_at,
          submitted_at: null,
          time_taken_seconds: null,
        };
      }
      const summary = buildResultSummary(quiz, attempt);
      return {
        id: summary.id,
        quiz_id: quiz.id,
        quiz_title: quiz.title,
        subject: quiz.subject,
        score: summary.score,
        total_marks: summary.total_marks,
        percentage: summary.percentage,
        passed: summary.passed,
        status: summary.status,
        started_at: summary.started_at,
        submitted_at: summary.submitted_at,
        time_taken_seconds: summary.time_taken_seconds,
      };
    })
    .filter(Boolean);
}

export async function mockGetMyStats() {
  await mockDelay(100);
  const attempts = await mockGetMyAttempts();
  const completed = attempts.filter((a) => a.status !== "in_progress");
  if (completed.length === 0) {
    return {
      quizzes_taken: 0,
      average_percentage: 0,
      best_percentage: 0,
      pass_count: 0,
      streak: 0,
    };
  }
  const totalPct = completed.reduce((sum, a) => sum + (a.percentage || 0), 0);
  const bestPct = Math.max(...completed.map((a) => a.percentage || 0));
  const passCount = completed.filter((a) => a.passed).length;

  let streak = 0;
  for (const item of completed) {
    if (item.passed) streak += 1;
    else break;
  }

  return {
    quizzes_taken: completed.length,
    average_percentage: Math.round(totalPct / completed.length),
    best_percentage: bestPct,
    pass_count: passCount,
    streak,
  };
}
