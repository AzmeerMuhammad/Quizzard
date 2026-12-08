import FocusAreas from "../../components/ai/FocusAreas";
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Target,
  Trophy,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyAttempts, getMyStats } from "../../api/attemptApi";
import { getStudentQuizzes } from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import QuizCard from "../../components/quiz/QuizCard";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError, formatShortDate } from "../../utils/formatters";

export default function StudentDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([getMyStats(), getStudentQuizzes(), getMyAttempts()])
      .then(([statsRes, quizzesRes, attemptsRes]) => {
        if (!active) return;
        setStats(statsRes);
        setQuizzes(quizzesRes);
        setAttempts(attemptsRes);
      })
      .catch((err) => {
        if (active)
          showToast(extractApiError(err, "Failed to load dashboard."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  const availablePreview = quizzes
    .filter((q) => q.my_status === "available" || q.my_status === "in_progress")
    .slice(0, 2);

  const recentAttempts = attempts.slice(0, 4);

  return (
    <PageShell showSidebar>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <Badge tone="sky" className="mb-2">
            Student Hub
          </Badge>
          <h1 className="h2 m-0">
            Hey {user?.name?.split(" ")[0] || "there"}, ready for a challenge?
          </h1>
        </div>
        <Link to="/student/quizzes" className="qf-btn qf-btn-primary">
          Browse All Quizzes
          <ArrowRight size={17} />
        </Link>
      </div>

      <FocusAreas />
      {/* Stat / Streak Chips */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-xl-3">
          <Card tint="paper" padding="p-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Quizzes Taken
              </span>
              <BookOpen size={18} />
            </div>
            <div className="font-mono-num fw-bold fs-2">
              {loading ? "—" : (stats?.quizzes_taken ?? 0)}
            </div>
          </Card>
        </div>
        <div className="col-6 col-xl-3">
          <Card tint="sky" padding="p-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Average Score
              </span>
              <Target size={18} />
            </div>
            <div className="font-mono-num fw-bold fs-2">
              {loading ? "—" : `${stats?.average_percentage ?? 0}%`}
            </div>
          </Card>
        </div>
        <div className="col-6 col-xl-3">
          <Card tint="mint" padding="p-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Best Score
              </span>
              <Trophy size={18} />
            </div>
            <div className="font-mono-num fw-bold fs-2">
              {loading ? "—" : `${stats?.best_percentage ?? 0}%`}
            </div>
          </Card>
        </div>
        <div className="col-6 col-xl-3">
          <Card tint="sun" padding="p-3">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Pass Streak
              </span>
              <Flame size={18} />
            </div>
            <div className="font-mono-num fw-bold fs-2">
              {loading ? "—" : (stats?.streak ?? 0)}
            </div>
          </Card>
        </div>
      </div>

      {/* Available Quizzes Preview */}
      <section className="mb-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h2 className="h4 m-0">Available Right Now</h2>
          <Link to="/student/quizzes" className="small fw-bold">
            See all ({quizzes.length})
          </Link>
        </div>

        {loading ? (
          <SkeletonCardGrid count={2} />
        ) : availablePreview.length === 0 ? (
          <EmptyState
            title="All caught up!"
            description="No unattempted active quizzes right now. Check your past results or browse closed quizzes."
            action={
              <Link to="/student/quizzes" className="qf-btn qf-btn-surface">
                Browse Catalog
              </Link>
            }
          />
        ) : (
          <div className="row g-3">
            {availablePreview.map((quiz, idx) => (
              <div className="col-12 col-md-6" key={quiz.id}>
                <QuizCard quiz={quiz} index={idx} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Results */}
      <section>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h2 className="h4 m-0">Recent Results</h2>
          <Link to="/student/results" className="small fw-bold">
            Full history
          </Link>
        </div>

        {loading ? (
          <SkeletonCardGrid count={2} />
        ) : recentAttempts.length === 0 ? (
          <EmptyState
            title="No attempts yet"
            description="Start your first timed quiz to unlock your score history."
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {recentAttempts.map((item) => (
              <Card
                key={item.id}
                padding="p-3"
                className="d-flex flex-wrap align-items-center justify-content-between gap-2"
              >
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="fw-bold">{item.quiz_title}</span>
                    <Badge tone="neutral">{item.subject}</Badge>
                  </div>
                  <div className="small text-body-secondary">
                    {item.status === "in_progress"
                      ? "Attempt in progress"
                      : `Submitted ${formatShortDate(item.submitted_at)}`}
                  </div>
                </div>
                <div className="d-flex align-items-center gap-3">
                  {item.status !== "in_progress" && (
                    <div className="text-end">
                      <div className="font-mono-num fw-bold fs-5">
                        {item.percentage}%
                      </div>
                      <Badge tone={item.passed ? "mint" : "rose"}>
                        {item.passed ? "Passed" : "Try Again"}
                      </Badge>
                    </div>
                  )}
                  <Link
                    to={
                      item.status === "in_progress"
                        ? `/student/attempt/${item.id}`
                        : `/student/results/${item.id}`
                    }
                    className="qf-btn qf-btn-surface qf-btn-sm"
                  >
                    <Award size={15} />
                    {item.status === "in_progress" ? "Resume" : "Review"}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </PageShell>
  );
}
