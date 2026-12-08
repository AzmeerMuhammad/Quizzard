import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Clock,
  HelpCircle,
  PlayCircle,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { startAttempt } from "../../api/attemptApi";
import { getStudentQuizDetail } from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import { extractApiError, formatDateTime } from "../../utils/formatters";

export default function QuizInstructions() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    getStudentQuizDetail(quizId)
      .then((data) => {
        if (active) setQuiz(data);
      })
      .catch((err) => {
        if (active) showToast(extractApiError(err, "Quiz not found."), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [quizId, showToast]);

  const handleConfirmStart = async () => {
    setStarting(true);
    try {
      const attempt = await startAttempt(quiz.id);
      setConfirmOpen(false);
      navigate(`/student/attempt/${attempt.id}`, {
        state: { initialAttempt: attempt },
      });
    } catch (err) {
      const msg = extractApiError(err, "Could not start quiz.");
      showToast(msg, "error");
      setConfirmOpen(false);
    } finally {
      setStarting(false);
    }
  };

  return (
    <PageShell showSidebar>
      <div className="mb-3">
        <Link to="/student/quizzes" className="qf-btn qf-btn-surface qf-btn-sm">
          <ArrowLeft size={16} />
          Back to Quizzes
        </Link>
      </div>

      {loading ? (
        <SkeletonCardGrid count={1} />
      ) : !quiz ? (
        <Card className="p-4">
          <h1 className="h4">Quiz unavailable</h1>
          <p className="text-body-secondary m-0">
            This quiz could not be loaded or is no longer published.
          </p>
        </Card>
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-8">
            <Card className="p-4 p-md-5">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                <Badge tone="sky">{quiz.subject}</Badge>
                <Badge tone="neutral">By {quiz.teacher_name}</Badge>
              </div>
              <h1 className="h2 mb-2">{quiz.title}</h1>
              <p className="text-body-secondary mb-4">
                {quiz.description ||
                  "Read the rules carefully before starting your timed attempt."}
              </p>

              <div className="row g-3 mb-4">
                <div className="col-6 col-sm-3">
                  <div className="qf-card qf-tint-paper p-3 text-center">
                    <HelpCircle size={18} className="mb-1" />
                    <div className="font-mono-num fw-bold fs-4">
                      {quiz.question_count}
                    </div>
                    <div className="small text-body-secondary">Questions</div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="qf-card qf-tint-sun p-3 text-center">
                    <Clock size={18} className="mb-1" />
                    <div className="font-mono-num fw-bold fs-4">
                      {quiz.duration_minutes}m
                    </div>
                    <div className="small text-body-secondary">Time Limit</div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="qf-card qf-tint-lilac p-3 text-center">
                    <Award size={18} className="mb-1" />
                    <div className="font-mono-num fw-bold fs-4">
                      {quiz.total_marks}
                    </div>
                    <div className="small text-body-secondary">Total Marks</div>
                  </div>
                </div>
                <div className="col-6 col-sm-3">
                  <div className="qf-card qf-tint-mint p-3 text-center">
                    <Award size={18} className="mb-1" />
                    <div className="font-mono-num fw-bold fs-4">
                      {quiz.pass_percentage}%
                    </div>
                    <div className="small text-body-secondary">Pass Mark</div>
                  </div>
                </div>
              </div>

              <div
                className="p-3 p-md-4 rounded-4 border border-2 border-dark mb-4"
                style={{ backgroundColor: "var(--peach)" }}
              >
                <div className="d-flex align-items-center gap-2 font-display fw-bold mb-2">
                  <ShieldAlert size={20} />
                  Important Exam Rules
                </div>
                <ul className="mb-0 ps-3 d-flex flex-column gap-1 small fw-medium">
                  <li>
                    You get <strong>one single attempt</strong> at this quiz.
                    Once submitted, you cannot re-enter.
                  </li>
                  <li>
                    The countdown timer is enforced by the server and{" "}
                    <strong>cannot be paused</strong>, even if you close the
                    tab.
                  </li>
                  <li>
                    Your selected answers autosave immediately, and the quiz
                    auto-submits when time runs out.
                  </li>
                  {quiz.closes_at && (
                    <li>
                      Submission window closes at{" "}
                      <strong className="font-mono-num">
                        {formatDateTime(quiz.closes_at)}
                      </strong>
                      .
                    </li>
                  )}
                </ul>
              </div>

              {quiz.my_status === "completed" && quiz.my_attempt_id ? (
                <Link
                  to={`/student/results/${quiz.my_attempt_id}`}
                  className="qf-btn qf-btn-primary qf-btn-lg"
                >
                  <Award size={19} />
                  View Your Result
                </Link>
              ) : quiz.my_status === "in_progress" && quiz.my_attempt_id ? (
                <Link
                  to={`/student/attempt/${quiz.my_attempt_id}`}
                  className="qf-btn qf-btn-sun qf-btn-lg"
                >
                  <PlayCircle size={19} />
                  Resume In-Progress Quiz
                </Link>
              ) : quiz.my_status === "expired" ? (
                <Badge tone="rose">Quiz Window Closed</Badge>
              ) : quiz.my_status === "upcoming" ? (
                <Badge tone="lilac">
                  Opens at {formatDateTime(quiz.opens_at)}
                </Badge>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => setConfirmOpen(true)}
                >
                  <PlayCircle size={19} />
                  Start Quiz Now
                </Button>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={confirmOpen}
        onClose={() => !starting && setConfirmOpen(false)}
        title="Ready to start the clock?"
        footer={
          <>
            <Button
              variant="surface"
              onClick={() => setConfirmOpen(false)}
              disabled={starting}
            >
              Not yet
            </Button>
            <Button
              variant="accent"
              onClick={handleConfirmStart}
              loading={starting}
            >
              Yes, Start Quiz
            </Button>
          </>
        }
      >
        <div className="d-flex align-items-start gap-3">
          <AlertTriangle
            size={28}
            color="var(--accent)"
            style={{ flexShrink: 0 }}
          />
          <p className="m-0 small">
            Starting <strong>{quiz?.title}</strong> begins a{" "}
            <strong>{quiz?.duration_minutes}-minute</strong> server timer
            immediately. You cannot pause or restart once you begin.
          </p>
        </div>
      </Modal>
    </PageShell>
  );
}
