import {
  ArrowDownUp,
  ArrowLeft,
  Award,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getQuizAnalytics } from "../../api/analyticsApi";
import QuestionDifficulty from "../../components/charts/QuestionDifficulty";
import ScoreDistribution from "../../components/charts/ScoreDistribution";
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

export default function QuizAnalytics() {
  const { quizId } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState("submitted_at");
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    let active = true;
    getQuizAnalytics(quizId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active)
          showToast(extractApiError(err, "Failed to load analytics."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quizId, showToast]);

  const sortedResults = useMemo(() => {
    if (!data?.results) return [];
    const copy = [...data.results];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortField === "student") {
        cmp = a.student.localeCompare(b.student);
      } else if (sortField === "score") {
        cmp = a.score - b.score;
      } else if (sortField === "time_taken_seconds") {
        cmp = a.time_taken_seconds - b.time_taken_seconds;
      } else {
        cmp = new Date(a.submitted_at) - new Date(b.submitted_at);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [data, sortField, sortDir]);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  return (
    <PageShell showSidebar>
      <div className="mb-3">
        <Link to="/teacher/quizzes" className="qf-btn qf-btn-surface qf-btn-sm">
          <ArrowLeft size={16} /> Back to My Quizzes
        </Link>
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : !data ? (
        <Card className="p-4">
          <h1 className="h4">Analytics unavailable</h1>
          <p className="text-body-secondary m-0">
            Could not load analytics for this quiz.
          </p>
        </Card>
      ) : (
        <>
          <div className="mb-4">
            <div className="d-flex flex-wrap gap-2 mb-2">
              <Badge tone="sky">Analytics Report</Badge>
              <Badge tone="neutral">{data.subject}</Badge>
            </div>
            <h1 className="h2 m-0">{data.quiz_title}</h1>
          </div>

          {/* Summary Stat Cards */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-4 col-xl">
              <Card tint="paper" padding="p-3">
                <div className="d-flex justify-content-between small fw-bold text-body-secondary mb-1">
                  <span>Attempts</span>
                  <Users size={16} />
                </div>
                <div className="font-mono-num fw-bold fs-3">
                  {data.total_attempts}
                </div>
              </Card>
            </div>
            <div className="col-6 col-md-4 col-xl">
              <Card tint="sky" padding="p-3">
                <div className="d-flex justify-content-between small fw-bold text-body-secondary mb-1">
                  <span>Average</span>
                  <Award size={16} />
                </div>
                <div className="font-mono-num fw-bold fs-3">
                  {data.average_percentage}%
                </div>
              </Card>
            </div>
            <div className="col-6 col-md-4 col-xl">
              <Card tint="mint" padding="p-3">
                <div className="d-flex justify-content-between small fw-bold text-body-secondary mb-1">
                  <span>Highest</span>
                  <TrendingUp size={16} />
                </div>
                <div className="font-mono-num fw-bold fs-3">
                  {data.highest}%
                </div>
              </Card>
            </div>
            <div className="col-6 col-md-6 col-xl">
              <Card tint="peach" padding="p-3">
                <div className="d-flex justify-content-between small fw-bold text-body-secondary mb-1">
                  <span>Lowest</span>
                  <TrendingDown size={16} />
                </div>
                <div className="font-mono-num fw-bold fs-3">{data.lowest}%</div>
              </Card>
            </div>
            <div className="col-12 col-md-6 col-xl">
              <Card tint="sun" padding="p-3">
                <div className="d-flex justify-content-between small fw-bold text-body-secondary mb-1">
                  <span>Pass Rate</span>
                  <CheckCircle2 size={16} />
                </div>
                <div className="font-mono-num fw-bold fs-3">
                  {data.pass_rate}%
                </div>
              </Card>
            </div>
          </div>

          {data.total_attempts === 0 ? (
            <EmptyState
              title="No student submissions yet"
              description="Once students submit attempts for this quiz, score distributions, question difficulty, and rankings will appear here."
            />
          ) : (
            <>
              {/* Charts Row */}
              <div className="row g-4 mb-4">
                <div className="col-12 col-lg-6">
                  <Card className="h-100">
                    <h2 className="h5 mb-1">Score Distribution</h2>
                    <p className="small text-body-secondary mb-3">
                      Number of students in each 10% score bucket
                    </p>
                    <ScoreDistribution data={data.score_distribution} />
                  </Card>
                </div>

                <div className="col-12 col-lg-6">
                  <Card className="h-100">
                    <h2 className="h5 mb-1">Per-Question Accuracy</h2>
                    <p className="small text-body-secondary mb-3">
                      Percentage of students who answered each question
                      correctly
                    </p>
                    <QuestionDifficulty data={data.question_difficulty} />
                  </Card>
                </div>
              </div>

              {/* Student Results Table */}
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h2 className="h4 m-0">
                  Student Results ({sortedResults.length})
                </h2>
                <div className="d-flex d-md-none gap-2">
                  <select
                    className="form-select form-select-sm"
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value)}
                    aria-label="Sort results by"
                  >
                    <option value="submitted_at">Sort: Submitted Date</option>
                    <option value="score">Sort: Score</option>
                    <option value="time_taken_seconds">Sort: Time Taken</option>
                    <option value="student">Sort: Name</option>
                  </select>
                </div>
              </div>

              <div className="d-none d-md-block qf-card table-responsive">
                <table className="table align-middle m-0">
                  <thead style={{ backgroundColor: "var(--paper)" }}>
                    <tr className="border-bottom border-2 border-dark">
                      <th className="py-3 ps-4">
                        <button
                          type="button"
                          onClick={() => toggleSort("student")}
                          className="btn btn-link text-dark fw-bold text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                        >
                          Student <ArrowDownUp size={14} />
                        </button>
                      </th>
                      <th className="py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("score")}
                          className="btn btn-link text-dark fw-bold text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                        >
                          Score <ArrowDownUp size={14} />
                        </button>
                      </th>
                      <th className="py-3">Status</th>
                      <th className="py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("time_taken_seconds")}
                          className="btn btn-link text-dark fw-bold text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                        >
                          Time Taken <ArrowDownUp size={14} />
                        </button>
                      </th>
                      <th className="py-3 pe-4">
                        <button
                          type="button"
                          onClick={() => toggleSort("submitted_at")}
                          className="btn btn-link text-dark fw-bold text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                        >
                          Submitted At <ArrowDownUp size={14} />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedResults.map((r, idx) => (
                      <tr
                        key={r.attempt_id || idx}
                        className="border-bottom border-dark"
                      >
                        <td className="ps-4 py-3 fw-bold">{r.student}</td>
                        <td className="font-mono-num fw-bold">
                          {r.score}/{r.total} ({r.percentage}%)
                        </td>
                        <td>
                          <Badge tone={r.passed ? "mint" : "rose"}>
                            {r.passed ? "Passed" : "Failed"}
                          </Badge>
                        </td>
                        <td className="font-mono-num small">
                          {formatDurationHuman(r.time_taken_seconds)}
                        </td>
                        <td className="pe-4 small text-body-secondary">
                          {formatDateTime(r.submitted_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="d-md-none d-flex flex-column gap-3">
                {sortedResults.map((r, idx) => (
                  <Card key={r.attempt_id || idx} padding="p-3">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold">{r.student}</span>
                      <Badge tone={r.passed ? "mint" : "rose"}>
                        {r.percentage}%
                      </Badge>
                    </div>
                    <div className="d-flex justify-content-between small text-body-secondary">
                      <span className="font-mono-num fw-bold text-dark">
                        {r.score}/{r.total} marks
                      </span>
                      <span className="font-mono-num">
                        {formatDurationHuman(r.time_taken_seconds)}
                      </span>
                    </div>
                    <div className="small text-body-secondary mt-1">
                      {formatDateTime(r.submitted_at)}
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </PageShell>
  );
}
