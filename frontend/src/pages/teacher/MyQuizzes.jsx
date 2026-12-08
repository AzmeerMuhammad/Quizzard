import {
  BarChart3,
  Edit3,
  Globe,
  Lock,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  deleteTeacherQuiz,
  getTeacherQuizzes,
  togglePublishQuiz,
} from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Modal from "../../components/ui/Modal";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import { extractApiError, formatShortDate } from "../../utils/formatters";

export default function MyQuizzes() {
  const { showToast } = useToast();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadQuizzes = () => {
    setLoading(true);
    getTeacherQuizzes()
      .then((res) => setQuizzes(res))
      .catch((err) =>
        showToast(extractApiError(err, "Failed to load quizzes."), "error"),
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadQuizzes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTogglePublish = async (quiz) => {
    setBusyId(quiz.id);
    try {
      const updated = await togglePublishQuiz(quiz.id);
      setQuizzes((prev) => prev.map((q) => (q.id === quiz.id ? updated : q)));
      showToast(
        updated.is_published
          ? "Quiz published to students!"
          : "Quiz moved to Draft.",
        "success",
      );
    } catch (err) {
      showToast(
        extractApiError(err, "Could not change publish status."),
        "error",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deleteTeacherQuiz(deleteTarget.id);
      setQuizzes((prev) => prev.filter((q) => q.id !== deleteTarget.id));
      showToast("Quiz deleted.", "info");
      setDeleteTarget(null);
    } catch (err) {
      showToast(extractApiError(err, "Could not delete quiz."), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageShell showSidebar>
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <Badge tone="sun" className="mb-2">
            Quiz Manager
          </Badge>
          <h1 className="h2 m-0">My Quizzes</h1>
        </div>
        <Link to="/teacher/quizzes/new" className="qf-btn qf-btn-primary">
          <PlusCircle size={18} />
          Create Quiz
        </Link>
      </div>

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : quizzes.length === 0 ? (
        <EmptyState
          title="No quizzes yet"
          description="Click Create Quiz to start building questions and publishing timed tests."
          action={
            <Link to="/teacher/quizzes/new" className="qf-btn qf-btn-primary">
              Create Quiz
            </Link>
          }
        />
      ) : (
        <div className="d-flex flex-column gap-3">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} padding="p-3 p-md-4">
              <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <Badge tone={quiz.is_published ? "mint" : "sun"}>
                      {quiz.is_published ? "Published" : "Draft"}
                    </Badge>
                    <Badge tone="neutral">{quiz.subject}</Badge>
                    <span className="small text-body-secondary">
                      Created {formatShortDate(quiz.created_at)}
                    </span>
                  </div>
                  <h2 className="h5 mb-1">{quiz.title}</h2>
                  <div className="small text-body-secondary">
                    <span className="font-mono-num fw-bold">
                      {quiz.question_count}
                    </span>{" "}
                    questions ·{" "}
                    <span className="font-mono-num fw-bold">
                      {quiz.total_marks}
                    </span>{" "}
                    marks ·{" "}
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
                  <Button
                    variant={quiz.is_published ? "surface" : "mint"}
                    size="sm"
                    loading={busyId === quiz.id}
                    disabled={quiz.attempt_count > 0}
                    title={
                      quiz.attempt_count > 0
                        ? "Publication is locked after an attempt"
                        : undefined
                    }
                    onClick={() => handleTogglePublish(quiz)}
                  >
                    {quiz.is_published ? (
                      <Lock size={15} />
                    ) : (
                      <Globe size={15} />
                    )}
                    {quiz.is_published ? "Unpublish" : "Publish"}
                  </Button>

                  <Link
                    to={`/teacher/quizzes/${quiz.id}/edit`}
                    className="qf-btn qf-btn-surface qf-btn-sm"
                  >
                    <Edit3 size={15} />
                    Edit
                  </Link>

                  <Link
                    to={`/teacher/quizzes/${quiz.id}/analytics`}
                    className="qf-btn qf-btn-sm"
                    style={{
                      backgroundColor: "var(--sky)",
                      color: "var(--ink)",
                    }}
                  >
                    <BarChart3 size={15} />
                    Analytics
                  </Link>

                  <Button
                    variant="rose"
                    size="sm"
                    onClick={() => setDeleteTarget(quiz)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !busyId && setDeleteTarget(null)}
        title="Delete this quiz?"
        footer={
          <>
            <Button
              variant="surface"
              onClick={() => setDeleteTarget(null)}
              disabled={Boolean(busyId)}
            >
              Cancel
            </Button>
            <Button
              variant="rose"
              onClick={handleConfirmDelete}
              loading={Boolean(busyId)}
            >
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="m-0 small">
          Deleting <strong>{deleteTarget?.title}</strong> will also remove all{" "}
          <strong>{deleteTarget?.attempt_count || 0}</strong> student attempt
          records. This cannot be undone.
        </p>
      </Modal>
    </PageShell>
  );
}
