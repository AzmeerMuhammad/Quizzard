import confetti from "canvas-confetti";
import { ArrowLeft, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAttemptResult } from "../../api/attemptApi";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import {
  extractApiError,
  formatDateTime,
  formatDurationHuman,
} from "../../utils/formatters";

export default function ResultPage() {
  const { attemptId } = useParams();
  const { showToast } = useToast();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [displayPct, setDisplayPct] = useState(0);

  useEffect(() => {
    let active = true;
    getAttemptResult(attemptId)
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err) => {
        if (active)
          showToast(extractApiError(err, "Could not load result."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attemptId, showToast]);

  // Animated score count-up + confetti burst on pass (respects reduced motion)
  useEffect(() => {
    if (!result) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (result.passed && !reducedMotion) {
      confetti({
        particleCount: 80,
        spread: 68,
        origin: { y: 0.6 },
        colors: ["#2F5BFF", "#FFC83D", "#2BB594", "#FF6B4A"],
      });
    }

    if (reducedMotion) {
      setDisplayPct(result.percentage);
      return;
    }

    let rafId;
    const start = performance.now();
    const duration = 650;
    const target = result.percentage;

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplayPct(Math.round(target * progress));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [result]);

  return (
    <PageShell showSidebar>
      <div className="d-flex flex-wrap gap-2 mb-3">
        <Link to="/student/results" className="qf-btn qf-btn-surface qf-btn-sm">
          <ArrowLeft size={16} />
          All Results
        </Link>
        <Link to="/student/quizzes" className="qf-btn qf-btn-surface qf-btn-sm">
          Browse Quizzes
        </Link>
      </div>

      {loading ? (
        <SkeletonCardGrid count={2} />
      ) : !result ? (
        <Card className="p-4">
          <h1 className="h4">Result unavailable</h1>
          <p className="text-body-secondary m-0">
            Could not locate the graded result for this attempt.
          </p>
        </Card>
      ) : (
        <>
          {/* Summary Banner */}
          <Card
            tint={result.passed ? "mint" : "peach"}
            className="p-4 p-md-5 mb-4"
          >
            <div className="row g-4 align-items-center">
              <div className="col-12 col-md-7">
                <div className="d-flex flex-wrap gap-2 mb-2">
                  <Badge tone="neutral">{result.subject}</Badge>
                  {result.submitted_late && (
                    <Badge tone="rose">Auto-closed after deadline</Badge>
                  )}
                </div>
                <h1 className="h2 mb-2">{result.quiz_title}</h1>
                <p className="small fw-medium mb-3">
                  Submitted on {formatDateTime(result.submitted_at)}
                </p>
                <div className="d-flex flex-wrap gap-3 small fw-bold">
                  <span className="d-inline-flex align-items-center gap-1">
                    <Clock size={16} />
                    Time taken: {formatDurationHuman(result.time_taken_seconds)}
                  </span>
                  <span>
                    Pass threshold:{" "}
                    <span className="font-mono-num">
                      {result.pass_percentage}%
                    </span>
                  </span>
                </div>
              </div>

              <div className="col-12 col-md-5 text-md-end">
                <div className="d-inline-flex flex-column align-items-md-end gap-2">
                  <div
                    className="qf-stamp"
                    style={{
                      backgroundColor: result.passed
                        ? "var(--sun)"
                        : "var(--rose)",
                      color: result.passed ? "var(--ink)" : "#FFFFFF",
                    }}
                  >
                    {result.passed ? "PASSED" : "TRY AGAIN"}
                  </div>
                  <div className="font-mono-num fw-bold display-4 lh-1 mt-2">
                    {displayPct}%
                  </div>
                  <div className="font-mono-num fw-bold">
                    {result.score} / {result.total_marks} marks
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Per-Question Answer Review */}
          <h2 className="h4 mb-3">Answer Review</h2>
          <div className="d-flex flex-column gap-3">
            {result.questions.map((q, idx) => (
              <Card key={q.id} className="p-4">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <Badge tone="neutral">Q{idx + 1}</Badge>
                    <Badge tone={q.is_correct ? "mint" : "rose"}>
                      {q.is_correct ? `+${q.marks} marks` : "0 marks"}
                    </Badge>
                  </div>
                  {q.is_correct ? (
                    <span className="d-inline-flex align-items-center gap-1 small fw-bold text-success">
                      <CheckCircle2 size={17} /> Correct
                    </span>
                  ) : (
                    <span className="d-inline-flex align-items-center gap-1 small fw-bold text-danger">
                      <XCircle size={17} />{" "}
                      {q.selected_option_id ? "Incorrect" : "Not answered"}
                    </span>
                  )}
                </div>

                <h3 className="h5 mb-3">{q.text}</h3>

                <div className="d-flex flex-column gap-2">
                  {q.options.map((opt, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx);
                    const isSelected = q.selected_option_id === opt.id;
                    const isRight = opt.is_correct;

                    let bg = "var(--surface)";
                    if (isRight) bg = "#D7F5ED";
                    else if (isSelected && !isRight) bg = "#FFE5E6";

                    return (
                      <div
                        key={opt.id}
                        className="p-3 rounded-3 border border-2 border-dark d-flex flex-wrap align-items-center justify-content-between gap-2"
                        style={{ backgroundColor: bg }}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <span className="font-mono-num fw-bold">
                            {letter}.
                          </span>
                          <span
                            className={isRight || isSelected ? "fw-bold" : ""}
                          >
                            {opt.text}
                          </span>
                        </div>
                        <div className="d-flex gap-2">
                          {isSelected && <Badge tone="sun">Your choice</Badge>}
                          {isRight && <Badge tone="mint">Correct answer</Badge>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
}
