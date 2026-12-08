import { requireMockUser } from "./mockAuth";
import { loadMockDb, makeMockError, mockDelay } from "./mockDb";

const BUCKETS = [
  { range: "0-10", min: 0, max: 10 },
  { range: "11-20", min: 11, max: 20 },
  { range: "21-30", min: 21, max: 30 },
  { range: "31-40", min: 31, max: 40 },
  { range: "41-50", min: 41, max: 50 },
  { range: "51-60", min: 51, max: 60 },
  { range: "61-70", min: 61, max: 70 },
  { range: "71-80", min: 71, max: 80 },
  { range: "81-90", min: 81, max: 90 },
  { range: "91-100", min: 91, max: 100 },
];

export async function mockGetQuizAnalytics(quizId) {
  await mockDelay();
  const db = loadMockDb();
  const teacher = requireMockUser(db, "teacher");
  const quiz = db.quizzes.find((q) => q.id === Number(quizId));
  if (!quiz) throw makeMockError(404, "Quiz not found.");
  if (quiz.teacher_id !== teacher.id) {
    throw makeMockError(
      403,
      "You can only view analytics for your own quizzes.",
    );
  }

  const completedAttempts = db.attempts.filter(
    (a) => a.quiz_id === quiz.id && a.status !== "in_progress",
  );

  const distribution = BUCKETS.map((b) => ({ range: b.range, count: 0 }));

  if (completedAttempts.length === 0) {
    return {
      quiz_id: quiz.id,
      quiz_title: quiz.title,
      subject: quiz.subject,
      pass_percentage: quiz.pass_percentage,
      total_attempts: 0,
      average_percentage: 0,
      highest: 0,
      lowest: 0,
      pass_rate: 0,
      score_distribution: distribution,
      question_difficulty: quiz.questions.map((q) => ({
        question_id: q.id,
        text: q.text,
        percent_correct: 0,
      })),
      results: [],
    };
  }

  const percentages = completedAttempts.map((a) =>
    a.total_marks > 0 ? Math.round((a.score / a.total_marks) * 100) : 0,
  );

  percentages.forEach((pct) => {
    const bucket =
      BUCKETS.find((b) => pct >= b.min && pct <= b.max) || BUCKETS[0];
    const target = distribution.find((d) => d.range === bucket.range);
    if (target) target.count += 1;
  });

  const avgPct = Math.round(
    percentages.reduce((s, p) => s + p, 0) / percentages.length,
  );
  const highest = Math.max(...percentages);
  const lowest = Math.min(...percentages);
  const passedCount = percentages.filter(
    (p) => p >= quiz.pass_percentage,
  ).length;
  const passRate = Math.round((passedCount / percentages.length) * 100);

  const questionDifficulty = quiz.questions.map((q) => {
    const correctCount = completedAttempts.filter((attempt) => {
      const ans = attempt.answers.find((a) => a.question_id === q.id);
      return Boolean(ans?.is_correct);
    }).length;
    return {
      question_id: q.id,
      text: q.text,
      percent_correct: Math.round(
        (correctCount / completedAttempts.length) * 100,
      ),
    };
  });

  const results = completedAttempts
    .map((attempt) => {
      const student = db.users.find((u) => u.id === attempt.student_id);
      const pct =
        attempt.total_marks > 0
          ? Math.round((attempt.score / attempt.total_marks) * 100)
          : 0;
      const timeTaken = Math.max(
        1,
        Math.round(
          (new Date(attempt.submitted_at) - new Date(attempt.started_at)) /
            1000,
        ),
      );
      return {
        attempt_id: attempt.id,
        student: student?.name || `Student #${attempt.student_id}`,
        score: attempt.score,
        total: attempt.total_marks,
        percentage: pct,
        passed: pct >= quiz.pass_percentage,
        time_taken_seconds: timeTaken,
        submitted_at: attempt.submitted_at,
      };
    })
    .sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

  return {
    quiz_id: quiz.id,
    quiz_title: quiz.title,
    subject: quiz.subject,
    pass_percentage: quiz.pass_percentage,
    total_attempts: completedAttempts.length,
    average_percentage: avgPct,
    highest,
    lowest,
    pass_rate: passRate,
    score_distribution: distribution,
    question_difficulty: questionDifficulty,
    results,
  };
}
