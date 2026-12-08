import {
  BarChart3,
  BookOpen,
  Edit3,
  PlusCircle,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getQuizAnalytics } from "../../api/analyticsApi";
import { getTeacherQuizzes } from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [quizzes, setQuizzes] = useState([]);
  const [avgAcrossQuizzes, setAvgAcrossQuizzes] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getTeacherQuizzes()
      .then(async (list) => {
        if (!active) return;
        setQuizzes(list);
        const withAttempts = list.filter((q) => q.attempt_count > 0);
        if (withAttempts.length > 0) {
          const analyticsList = await Promise.all(
            withAttempts.map((q) => getQuizAnalytics(q.id).catch(() => null)),
          );
          if (!active) return;
          const valid = analyticsList.filter((a) => a && a.total_attempts > 0);
          if (valid.length > 0) {
            const avg = Math.round(
              valid.reduce((s, a) => s + a.average_percentage, 0) /
                valid.length,
            );
            setAvgAcrossQuizzes(avg);
          }
        }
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

  const totalAttempts = quizzes.reduce(
    (sum, q) => sum + (q.attempt_count || 0),
    0,
  );
  const recentQuizzes = quizzes.slice(0, 4);

  return (
    <PageShell showSidebar>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <Badge tone="lilac" className="mb-2">
            Teacher Studio
          </Badge>
          <h1 className="h2 m-0">Welcome, {user?.name}</h1>
        </div>
        <Link to="/teacher/quizzes/new" className="qf-btn qf-btn-primary">
          <PlusCircle size={18} />
          New Quiz
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-4">
          <Card tint="lilac" padding="p-4">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Total Quizzes
              </span>
              <BookOpen size={19} />
            </div>
            <div className="font-mono-num fw-bold display-6">
              {loading ? "—" : quizzes.length}
            </div>
          </Card>
        </div>

        <div className="col-12 col-sm-4">
          <Card tint="sky" padding="p-4">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Total Attempts
              </span>
              <Users size={19} />
            </div>
            <div className="font-mono-num fw-bold display-6">
              {loading ? "—" : totalAttempts}
            </div>
          </Card>
        </div>

        <div className="col-12 col-sm-4">
          <Card tint="mint" padding="p-4">
            <div className="d-flex align-items-center justify-content-between mb-1">
              <span className="small fw-bold text-body-secondary">
                Avg Score Across Quizzes
              </span>
              <TrendingUp size={19} />
            </div>
            <div className="font-mono-num fw-bold display-6">
              {loading ? "—" : `${avgAcrossQuizzes}%`}
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Quizzes */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h2 className="h4 m-0">Recent Quizzes</h2>
        <Link to="/teacher/quizzes" className="small fw-bold">
          Manage all ({quizzes.length})
        </Link>
      </div>

      {loading ? (
        <SkeletonCardGrid count={2} />
      ) : recentQuizzes.length === 0 ? (
        <EmptyState
          title="No quizzes created yet"
          description="Build your first timed quiz with auto-grading and live analytics."
          action={
            <Link to="/teacher/quizzes/new" className="qf-btn qf-btn-primary">
              Create Your First Quiz
            </Link>
          }
        />
      ) : (
        <div className="row g-3">
          {recentQuizzes.map((quiz) => (
            <div className="col-12 col-md-6" key={quiz.id}>
              <Card className="h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <Badge tone="neutral">{quiz.subject}</Badge>
                    <Badge tone={quiz.is_published ? "mint" : "sun"}>
                      {quiz.is_published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                  <h3 className="h5 mb-1">{quiz.title}</h3>
                  <div className="small text-body-secondary mb-3">
                    <span className="font-mono-num fw-bold">
                      {quiz.question_count}
                    </span>{" "}
                    Qs ·{" "}
                    <span className="font-mono-num fw-bold">
                      {quiz.duration_minutes}m
                    </span>{" "}
                    ·{" "}
                    <span className="font-mono-num fw-bold">
                      {quiz.attempt_count}
                    </span>{" "}
                    attempts
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <Link
                    to={`/teacher/quizzes/${quiz.id}/edit`}
                    className="qf-btn qf-btn-surface qf-btn-sm"
                  >
                    <Edit3 size={15} /> Edit
                  </Link>
                  <Link
                    to={`/teacher/quizzes/${quiz.id}/analytics`}
                    className="qf-btn qf-btn-sky qf-btn-sm"
                    style={{ backgroundColor: "var(--sky)" }}
                  >
                    <BarChart3 size={15} /> Analytics
                  </Link>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}
