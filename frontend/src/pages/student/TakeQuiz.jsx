import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Grid,
  Send,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  getAttempt,
  saveAttemptAnswer,
  submitAttempt,
} from "../../api/attemptApi";
import PageShell from "../../components/layout/PageShell";
import QuestionPalette from "../../components/quiz/QuestionPalette";
import TimerRing from "../../components/quiz/TimerRing";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import ProgressBar from "../../components/ui/ProgressBar";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useCountdown } from "../../hooks/useCountdown";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

export default function TakeQuiz() {
  const { attemptId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [attempt, setAttempt] = useState(
    location.state?.initialAttempt || null,
  );
  const [loading, setLoading] = useState(!location.state?.initialAttempt);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answersMap, setAnswersMap] = useState({});
  const [flaggedSet, setFlaggedSet] = useState(() => new Set());
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);

  const autoSubmitFired = useRef(false);
  const pendingSaves = useRef(Promise.resolve());

  const hydrateAttempt = useCallback(
    (data) => {
      if (data.status !== "in_progress") {
        navigate(`/student/results/${data.id}`, { replace: true });
        return;
      }
      setAttempt(data);
      const map = {};
      (data.saved_answers || []).forEach((ans) => {
        if (ans.selected_option_id) {
          map[ans.question_id] = ans.selected_option_id;
        }
      });
      setAnswersMap(map);
    },
    [navigate],
  );

  // Always fetch fresh attempt state on mount/refresh so deadline and saved answers match server
  useEffect(() => {
    let active = true;
    getAttempt(attemptId)
      .then((data) => {
        if (active) hydrateAttempt(data);
      })
      .catch((err) => {
        if (active) {
          showToast(
            extractApiError(err, "Unable to load quiz attempt."),
            "error",
          );
          navigate("/student/quizzes", { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attemptId, hydrateAttempt, navigate, showToast]);

  const handleFinalSubmit = useCallback(
    async (isAuto = false) => {
      if (submitting) return;
      setSubmitting(true);
      try {
        await pendingSaves.current;
        await submitAttempt(attemptId);
        showToast(
          isAuto
            ? "Time is up! Your quiz was auto-submitted."
            : "Quiz submitted! Nice one!",
          isAuto ? "warning" : "success",
        );
        navigate(`/student/results/${attemptId}`, { replace: true });
      } catch (err) {
        showToast(
          extractApiError(err, "Submission failed. Retrying..."),
          "error",
        );
        autoSubmitFired.current = false;
        setSubmitting(false);
      }
    },
    [attemptId, navigate, showToast, submitting],
  );

  const handleExpire = useCallback(() => {
    if (autoSubmitFired.current || !attempt) return;
    autoSubmitFired.current = true;
    handleFinalSubmit(true);
  }, [attempt, handleFinalSubmit]);

  const { secondsLeft, isWarning, isUrgent } = useCountdown(
    attempt?.deadline,
    attempt?.server_time,
    handleExpire,
  );

  const questions = attempt?.questions || [];
  const currentQuestion = questions[currentIdx];

  const handleSelectOption = async (questionId, optionId) => {
    if (submitting || secondsLeft <= 0) return;
    const previousOption = answersMap[questionId];
    setAnswersMap((prev) => ({ ...prev, [questionId]: optionId }));
    setSaving(true);
    try {
      const save = pendingSaves.current
        .catch(() => {})
        .then(() =>
          saveAttemptAnswer(attemptId, {
            question_id: questionId,
            selected_option_id: optionId,
          }),
        );
      pendingSaves.current = save;
      await save;
    } catch (err) {
      setAnswersMap((prev) => {
        if (prev[questionId] !== optionId) return prev;
        const next = { ...prev };
        if (previousOption) next[questionId] = previousOption;
        else delete next[questionId];
        return next;
      });
      showToast(
        extractApiError(
          err,
          "Could not autosave answer. Select it again to retry.",
        ),
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (attempt && secondsLeft === 0 && !submitting) {
      const retry = setTimeout(handleExpire, 2000);
      return () => clearTimeout(retry);
    }
  }, [attempt, secondsLeft, submitting, handleExpire]);

  const toggleFlag = (questionId) => {
    setFlaggedSet((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  // Keyboard navigation: 1-6 selects option; Left/Right arrows move between questions
  useEffect(() => {
    if (!currentQuestion || submitModalOpen) return;
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;
      const num = Number(e.key);
      if (num >= 1 && num <= currentQuestion.options.length) {
        handleSelectOption(
          currentQuestion.id,
          currentQuestion.options[num - 1].id,
        );
      } else if (e.key === "ArrowRight" && currentIdx < questions.length - 1) {
        setCurrentIdx((i) => i + 1);
      } else if (e.key === "ArrowLeft" && currentIdx > 0) {
        setCurrentIdx((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion, currentIdx, questions.length, submitModalOpen]);

  if (loading || !attempt) {
    return (
      <PageShell>
        <SkeletonCardGrid count={2} />
      </PageShell>
    );
  }

  const answeredCount = Object.keys(answersMap).length;
  const unansweredCount = questions.length - answeredCount;
  const totalDurationSeconds = (attempt.duration_minutes || 10) * 60;

  return (
    <PageShell>
      {/* Sticky Top Quiz Bar (mobile-first) */}
      <div
        className="sticky-top py-2 mb-4 border-bottom border-2 border-dark"
        style={{ backgroundColor: "var(--paper)", top: "64px", zIndex: 1020 }}
      >
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="flex-grow-1" style={{ minWidth: "180px" }}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="font-display fw-bold text-truncate">
                {attempt.quiz_title}
              </span>
              {saving && <Badge tone="sun">Saving...</Badge>}
            </div>
            <ProgressBar
              value={answeredCount}
              max={questions.length}
              label={`${answeredCount} of ${questions.length} answered`}
            />
          </div>

          <div className="d-flex align-items-center gap-2">
            <TimerRing
              secondsLeft={secondsLeft}
              totalSeconds={totalDurationSeconds}
              isWarning={isWarning}
              isUrgent={isUrgent}
            />
            <Button
              variant="surface"
              size="sm"
              className="d-lg-none"
              onClick={() => setShowMobilePalette((s) => !s)}
              aria-label="Toggle question palette"
            >
              <Grid size={17} />
            </Button>
          </div>
        </div>
      </div>

      {showMobilePalette && (
        <div className="d-lg-none mb-4">
          <QuestionPalette
            questions={questions}
            currentIndex={currentIdx}
            answersMap={answersMap}
            flaggedSet={flaggedSet}
            onSelect={(idx) => {
              setCurrentIdx(idx);
              setShowMobilePalette(false);
            }}
          />
        </div>
      )}

      <div className="row g-4 align-items-start">
        {/* Main Question Area */}
        <div className="col-12 col-lg-8">
          {currentQuestion && (
            <Card className="p-4 p-md-5">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div className="d-flex align-items-center gap-2">
                  <Badge tone="primary">
                    Question {currentIdx + 1} / {questions.length}
                  </Badge>
                  <Badge tone="neutral">
                    <span className="font-mono-num">
                      {currentQuestion.marks}
                    </span>{" "}
                    {currentQuestion.marks === 1 ? "mark" : "marks"}
                  </Badge>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.id)}
                  aria-pressed={flaggedSet.has(currentQuestion.id)}
                  className={`qf-btn qf-btn-sm ${
                    flaggedSet.has(currentQuestion.id)
                      ? "qf-btn-sun"
                      : "qf-btn-surface"
                  }`}
                >
                  <Flag size={15} />
                  {flaggedSet.has(currentQuestion.id)
                    ? "Flagged"
                    : "Flag for review"}
                </button>
              </div>

              <h2 className="h3 mb-4">
                {currentQuestion.image && (
                  <img
                    className="question-image"
                    src={currentQuestion.image}
                    alt="Question illustration"
                  />
                )}
                {currentQuestion.text}
              </h2>

              <div
                role="radiogroup"
                aria-label={`Options for question ${currentIdx + 1}`}
                className="d-flex flex-column gap-3 mb-4"
              >
                {currentQuestion.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = answersMap[currentQuestion.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={submitting || secondsLeft <= 0}
                      onClick={() =>
                        handleSelectOption(currentQuestion.id, opt.id)
                      }
                      className={`qf-option-btn ${isSelected ? "selected" : ""}`}
                    >
                      <span
                        className="d-inline-flex align-items-center justify-content-center font-mono-num fw-bold flex-shrink-0"
                        style={{
                          width: "34px",
                          height: "34px",
                          backgroundColor: isSelected
                            ? "var(--ink)"
                            : "var(--paper)",
                          color: isSelected ? "#FFFFFF" : "var(--ink)",
                          border: "2px solid var(--ink)",
                          borderRadius: "8px",
                        }}
                      >
                        {letter}
                      </span>
                      <span className="flex-grow-1">{opt.text}</span>
                      {isSelected && (
                        <CheckCircle2 size={20} strokeWidth={2.5} />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top border-2 border-dark">
                <Button
                  variant="surface"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={18} />
                  Previous
                </Button>

                <div className="d-flex gap-2">
                  {currentIdx < questions.length - 1 ? (
                    <Button
                      variant="primary"
                      onClick={() =>
                        setCurrentIdx((i) =>
                          Math.min(questions.length - 1, i + 1),
                        )
                      }
                    >
                      Next
                      <ChevronRight size={18} />
                    </Button>
                  ) : (
                    <Button
                      variant="accent"
                      onClick={() => setSubmitModalOpen(true)}
                    >
                      <Send size={17} />
                      Finish &amp; Submit
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Desktop Question Palette + Submit Button */}
        <div className="col-12 col-lg-4 d-none d-lg-flex flex-column gap-3">
          <QuestionPalette
            questions={questions}
            currentIndex={currentIdx}
            answersMap={answersMap}
            flaggedSet={flaggedSet}
            onSelect={(idx) => setCurrentIdx(idx)}
          />
          <Button
            variant="accent"
            size="lg"
            className="w-100"
            onClick={() => setSubmitModalOpen(true)}
          >
            <Send size={18} />
            Submit Quiz
          </Button>
          <p className="small text-body-secondary text-center m-0">
            Tip: Use keys <kbd>1</kbd>–<kbd>6</kbd> or arrow keys to navigate
            fast.
          </p>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      <Modal
        open={submitModalOpen}
        onClose={() => !submitting && setSubmitModalOpen(false)}
        title="Submit your quiz?"
        footer={
          <>
            <Button
              variant="surface"
              onClick={() => setSubmitModalOpen(false)}
              disabled={submitting}
            >
              Keep Reviewing
            </Button>
            <Button
              variant="accent"
              onClick={() => handleFinalSubmit(false)}
              loading={submitting}
            >
              Submit Final Answers
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="d-flex gap-2 flex-wrap">
            <Badge tone="mint">{answeredCount} Answered</Badge>
            <Badge tone={unansweredCount > 0 ? "rose" : "neutral"}>
              {unansweredCount} Unanswered
            </Badge>
            {flaggedSet.size > 0 && (
              <Badge tone="sun">{flaggedSet.size} Flagged</Badge>
            )}
          </div>
          {unansweredCount > 0 && (
            <div
              className="p-3 rounded-3 border border-2 border-dark d-flex align-items-center gap-2 small fw-bold"
              style={{ backgroundColor: "var(--peach)" }}
            >
              <AlertTriangle size={18} />
              You still have {unansweredCount} unanswered question
              {unansweredCount === 1 ? "" : "s"}.
            </div>
          )}
          <p className="small text-body-secondary m-0">
            Once submitted, answers are locked and graded immediately.
          </p>
        </div>
      </Modal>
    </PageShell>
  );
}
