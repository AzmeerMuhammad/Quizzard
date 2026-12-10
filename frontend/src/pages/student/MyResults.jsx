import { Award, Clock, PlayCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyAttempts } from "../../api/attemptApi";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import {
  extractApiError,
  formatDateTime,
  formatDurationHuman,
} from "../../utils/formatters";

export default function MyResults() {
  const { showToast } = useToast();
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getMyAttempts()
      .then((res) => {
        if (active) setAttempts(res);
      })
      .catch((err) => {
        if (active)
          showToast(extractApiError(err, "Failed to load history."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  return (
    <PageShell showSidebar>
      <div className="mb-4">
        <Badge tone="mint" className="mb-2">
          Attempt History
        </Badge>
        <h1 className="h2 mb-1">My Quiz Results</h1>
        <p className="small text-body-secondary m-0">
          Every quiz you have started or completed, with instant answer
          breakdowns.
        </p>
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : attempts.length === 0 ? (
        <EmptyState
          title="No completed quizzes yet"
          description="Take your first quiz from the catalog and your scores will show up here."
          action={
            <Link to="/student/quizzes" className="qf-btn qf-btn-primary">
              Browse Quizzes
            </Link>
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="d-none d-md-block qf-card table-responsive">
            <table className="table align-middle m-0">
              <thead style={{ backgroundColor: "var(--paper)" }}>
                <tr className="border-bottom border-2 border-dark">
                  <th className="py-3 ps-4">Quiz</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Score</th>
                  <th className="py-3">Time Taken</th>
                  <th className="py-3">Date</th>
                  <th className="py-3 pe-4 text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id} className="border-bottom border-dark">
                    <td className="ps-4 py-3">
                      <div className="fw-bold">{a.quiz_title}</div>
                      <div className="small text-body-secondary">
                        {a.subject}
                      </div>
                    </td>
                    <td>
                      {a.status === "in_progress" ? (
                        <Badge tone="sun">In Progress</Badge>
                      ) : (
                        <Badge tone={a.passed ? "mint" : "rose"}>
                          {a.passed ? "Passed" : "Try Again"}
                        </Badge>
                      )}
                    </td>
                    <td className="font-mono-num fw-bold">
                      {a.status === "in_progress"
                        ? "—"
                        : `${a.score}/${a.total_marks} (${a.percentage}%)`}
                    </td>
                    <td className="font-mono-num small">
                      {a.time_taken_seconds
                        ? formatDurationHuman(a.time_taken_seconds)
                        : "—"}
                    </td>
                    <td className="small text-body-secondary">
                      {formatDateTime(a.submitted_at || a.started_at)}
                    </td>
                    <td className="pe-4 text-end">
                      {a.status === "in_progress" ? (
                        <Link
                          to={`/student/attempt/${a.id}`}
                          className="qf-btn qf-btn-sun qf-btn-sm"
                        >
                          <PlayCircle size={15} /> Resume
                        </Link>
                      ) : (
                        <Link
                          to={`/student/results/${a.id}`}
                          className="qf-btn qf-btn-surface qf-btn-sm"
                        >
                          <Award size={15} /> Review
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="d-md-none d-flex flex-column gap-3">
            {attempts.map((a) => (
              <Card key={a.id} padding="p-3">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <div className="fw-bold">{a.quiz_title}</div>
                    <div className="small text-body-secondary">{a.subject}</div>
                  </div>
                  {a.status === "in_progress" ? (
                    <Badge tone="sun">In Progress</Badge>
                  ) : (
                    <Badge tone={a.passed ? "mint" : "rose"}>
                      {a.percentage}%
                    </Badge>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-3 small text-body-secondary mb-3">
                  {a.status !== "in_progress" && (
                    <span className="font-mono-num fw-bold text-dark">
                      {a.score}/{a.total_marks} marks
                    </span>
                  )}
                  {a.time_taken_seconds && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <Clock size={14} />{" "}
                      {formatDurationHuman(a.time_taken_seconds)}
                    </span>
                  )}
                </div>

                <Link
                  to={
                    a.status === "in_progress"
                      ? `/student/attempt/${a.id}`
                      : `/student/results/${a.id}`
                  }
                  className={`qf-btn qf-btn-sm w-100 ${
                    a.status === "in_progress" ? "qf-btn-sun" : "qf-btn-surface"
                  }`}
                >
                  {a.status === "in_progress"
                    ? "Resume Attempt"
                    : "View Answer Review"}
                </Link>
              </Card>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
}
