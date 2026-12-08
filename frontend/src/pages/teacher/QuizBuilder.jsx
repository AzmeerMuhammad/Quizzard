import ImageUpload from "../../components/upload/ImageUpload";
import CsvImportModal from "../../components/upload/CsvImportModal";
import AiGenerateModal from "../../components/ai/AiGenerateModal";
import { getFeatures } from "../../api/aiApi";
import { uploadImage } from "../../api/uploadApi";
import { ArrowLeft, Globe, Info, Plus, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createTeacherQuiz,
  getTeacherQuiz,
  updateTeacherQuiz,
} from "../../api/quizApi";
import PageShell from "../../components/layout/PageShell";
import QuestionEditor from "../../components/quiz/QuestionEditor";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { SkeletonCardGrid } from "../../components/ui/Skeleton";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

function toLocalDateTimeInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function emptyQuestion() {
  return {
    text: "",
    marks: 1,
    options: [
      { text: "", is_correct: true },
      { text: "", is_correct: false },
      { text: "", is_correct: false },
    ],
  };
}

export default function QuizBuilder() {
  const { quizId } = useParams();
  const isEditing = Boolean(quizId);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [passPercentage, setPassPercentage] = useState(60);
  const [opensAt, setOpensAt] = useState("");
  const [closesAt, setClosesAt] = useState("");
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [errors, setErrors] = useState({});
  const [isPublished, setIsPublished] = useState(false);
  const [cover, setCover] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  useEffect(() => {
    getFeatures()
      .then((data) => setAiEnabled(data.ai_generation))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let active = true;
    getTeacherQuiz(quizId)
      .then((quiz) => {
        if (!active) return;
        setCover(quiz.cover_image);
        setIsPublished(quiz.is_published);
        setTitle(quiz.title || "");
        setSubject(quiz.subject || "");
        setDescription(quiz.description || "");
        setDurationMinutes(quiz.duration_minutes || 10);
        setPassPercentage(quiz.pass_percentage || 60);
        setOpensAt(toLocalDateTimeInput(quiz.opens_at));
        setClosesAt(toLocalDateTimeInput(quiz.closes_at));
        setAttemptCount(quiz.attempt_count || 0);
        setQuestions(
          quiz.questions?.length ? quiz.questions : [emptyQuestion()],
        );
      })
      .catch((err) => {
        if (active) {
          showToast(extractApiError(err, "Could not load quiz."), "error");
          navigate("/teacher/quizzes", { replace: true });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isEditing, quizId, navigate, showToast]);

  const validate = () => {
    const next = {};
    if (!title.trim()) next.title = "Title is required.";
    if (!subject.trim()) next.subject = "Subject is required.";
    if (Number(durationMinutes) < 1) next.durationMinutes = "Minimum 1 minute.";
    if (Number(passPercentage) < 1 || Number(passPercentage) > 100) {
      next.passPercentage = "Must be between 1 and 100.";
    }
    if (opensAt && closesAt && new Date(opensAt) >= new Date(closesAt)) {
      next.closesAt = "Close time must be after open time.";
    }

    const qErrors = [];
    if (questions.length < 1) {
      next.questionsGlobal = "Add at least 1 question.";
    }

    questions.forEach((q, idx) => {
      const qe = {};
      if (!q.text.trim()) qe.text = "Question prompt cannot be empty.";
      const optErrs = q.options.map((o) => !o.text.trim());
      if (optErrs.some(Boolean)) {
        qe.options = optErrs;
        qe.optionsSummary = "Fill in every option or remove blank ones.";
      }
      const correctCount = q.options.filter((o) => o.is_correct).length;
      if (correctCount !== 1) {
        qe.correct = "Select exactly 1 correct option";
      }
      qErrors[idx] = qe;
    });

    const hasQErr = qErrors.some((qe) => Object.keys(qe).length > 0);
    if (hasQErr) next.questions = qErrors;

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (publishFlag) => {
    if (!validate()) {
      showToast("Please fix the highlighted validation errors.", "error");
      return;
    }

    const payload = {
      title: title.trim(),
      subject: subject.trim(),
      description: description.trim(),
      duration_minutes: Number(durationMinutes),
      pass_percentage: Number(passPercentage),
      opens_at: opensAt ? new Date(opensAt).toISOString() : null,
      closes_at: closesAt ? new Date(closesAt).toISOString() : null,
      is_published: attemptCount > 0 ? isPublished : publishFlag,
      questions: questions.map((q, idx) => ({
        ...(q.id ? { id: q.id } : {}),
        order: idx + 1,
        text: q.text.trim(),
        marks: Number(q.marks) || 1,
        options: q.options.map((o) => ({
          ...(o.id ? { id: o.id } : {}),
          text: o.text.trim(),
          is_correct: Boolean(o.is_correct),
        })),
      })),
    };

    setSaving(true);
    let savedQuiz;
    try {
      const saved = isEditing
        ? await updateTeacherQuiz(quizId, payload)
        : await createTeacherQuiz(payload);
      savedQuiz = saved;
      if (coverFile)
        await uploadImage(`/teacher/quizzes/${saved.id}/cover/`, coverFile);
      for (let i = 0; i < questions.length; i++) {
        if (questions[i].pendingImage)
          await uploadImage(
            `/teacher/questions/${saved.questions[i].id}/image/`,
            questions[i].pendingImage,
          );
      }
      showToast(
        "Quiz saved" + (publishFlag ? " and published!" : "!"),
        "success",
      );
      navigate("/teacher/quizzes");
    } catch (err) {
      showToast(extractApiError(err, "Could not save quiz."), "error");
      if (savedQuiz && !isEditing)
        navigate(`/teacher/quizzes/${savedQuiz.id}/edit`);
    } finally {
      setSaving(false);
    }
  };

  const moveQuestion = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= questions.length) return;
    const copy = [...questions];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setQuestions(copy);
  };

  const questionsLocked = isEditing && attemptCount > 0;

  return (
    <PageShell showSidebar>
      <CsvImportModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        onAdd={(rows) =>
          setQuestions((prev) => [
            ...prev.filter((q) => q.text.trim()),
            ...rows,
          ])
        }
      />
      <AiGenerateModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onAdd={(rows) =>
          setQuestions((prev) => [
            ...prev.filter((q) => q.text.trim()),
            ...rows,
          ])
        }
      />
      <div className="mb-3">
        <Link to="/teacher/quizzes" className="qf-btn qf-btn-surface qf-btn-sm">
          <ArrowLeft size={16} /> Back to My Quizzes
        </Link>
      </div>

      <div className="mb-4">
        <Badge tone="lilac" className="mb-2">
          {isEditing ? "Edit Quiz" : "Quiz Builder"}
        </Badge>
        <h1 className="h2 m-0">
          {isEditing
            ? "Update Quiz Details & Questions"
            : "Create a New Timed Quiz"}
        </h1>
      </div>

      {loading ? (
        <SkeletonCardGrid count={2} />
      ) : (
        <div className="d-flex flex-column gap-4">
          {/* Quiz Settings Card */}
          <Card className="p-4">
            <h2 className="h4 mb-3">1. Quiz Settings</h2>

            <div className="row g-3">
              <div className="col-12 col-md-7">
                <label htmlFor="qb-title" className="form-label fw-bold small">
                  Quiz Title
                </label>
                <input
                  id="qb-title"
                  type="text"
                  className={`form-control ${errors.title ? "is-invalid" : ""}`}
                  placeholder="e.g., Operating Systems Midterm"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                {errors.title && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.title}
                  </div>
                )}
              </div>

              <div className="col-12 col-md-5">
                <label
                  htmlFor="qb-subject"
                  className="form-label fw-bold small"
                >
                  Subject
                </label>
                <input
                  id="qb-subject"
                  disabled={isEditing && attemptCount > 0}
                  type="text"
                  className={`form-control ${errors.subject ? "is-invalid" : ""}`}
                  placeholder="e.g., Computer Science"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                {errors.subject && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.subject}
                  </div>
                )}
              </div>

              <div className="col-12">
                <label htmlFor="qb-desc" className="form-label fw-bold small">
                  Description (optional)
                </label>
                <textarea
                  id="qb-desc"
                  rows={2}
                  className="form-control"
                  placeholder="Briefly explain what topics this quiz covers..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="col-6 col-md-3">
                <label
                  htmlFor="qb-duration"
                  className="form-label fw-bold small"
                >
                  Duration (min)
                </label>
                <input
                  id="qb-duration"
                  disabled={isEditing && attemptCount > 0}
                  type="number"
                  min={1}
                  className={`form-control font-mono-num ${
                    errors.durationMinutes ? "is-invalid" : ""
                  }`}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
                {errors.durationMinutes && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.durationMinutes}
                  </div>
                )}
              </div>

              <div className="col-6 col-md-3">
                <label htmlFor="qb-pass" className="form-label fw-bold small">
                  Pass %
                </label>
                <input
                  id="qb-pass"
                  disabled={isEditing && attemptCount > 0}
                  type="number"
                  min={1}
                  max={100}
                  className={`form-control font-mono-num ${
                    errors.passPercentage ? "is-invalid" : ""
                  }`}
                  value={passPercentage}
                  onChange={(e) => setPassPercentage(e.target.value)}
                />
                {errors.passPercentage && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.passPercentage}
                  </div>
                )}
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="qb-opens" className="form-label fw-bold small">
                  Opens At (optional)
                </label>
                <input
                  id="qb-opens"
                  disabled={isEditing && attemptCount > 0}
                  type="datetime-local"
                  className="form-control"
                  value={opensAt}
                  onChange={(e) => setOpensAt(e.target.value)}
                />
              </div>

              <div className="col-12 col-md-3">
                <label htmlFor="qb-closes" className="form-label fw-bold small">
                  Closes At (optional)
                </label>
                <input
                  id="qb-closes"
                  disabled={isEditing && attemptCount > 0}
                  type="datetime-local"
                  className={`form-control ${errors.closesAt ? "is-invalid" : ""}`}
                  value={closesAt}
                  onChange={(e) => setClosesAt(e.target.value)}
                />
                {errors.closesAt && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.closesAt}
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="h4">Quiz cover</h2>
            {isEditing ? (
              <ImageUpload
                label="Cover image"
                path={`/teacher/quizzes/${quizId}/cover/`}
                value={cover}
                onChange={setCover}
              />
            ) : (
              <ImageUpload
                label="Cover image"
                value={cover}
                onChange={setCover}
                onFile={(file, preview) => {
                  setCoverFile(file);
                  setCover(preview);
                }}
              />
            )}
          </Card>
          {/* Questions Section */}
          <div>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h2 className="h4 m-0">2. Questions ({questions.length})</h2>
              {!questionsLocked && (
                <div className="d-flex flex-wrap gap-2">
                  <button
                    className="qf-btn qf-btn-surface"
                    onClick={() => setCsvOpen(true)}
                  >
                    Import questions from CSV
                  </button>
                  {aiEnabled && (
                    <button
                      className="qf-btn qf-btn-sun"
                      onClick={() => setAiOpen(true)}
                    >
                      Generate questions with AI
                    </button>
                  )}
                </div>
              )}
              {!questionsLocked && (
                <Button
                  variant="sun"
                  size="sm"
                  onClick={() =>
                    setQuestions((prev) => [...prev, emptyQuestion()])
                  }
                >
                  <Plus size={16} /> Add Question
                </Button>
              )}
            </div>

            {questionsLocked && (
              <div
                className="p-3 mb-3 rounded-4 border border-2 border-dark d-flex align-items-center gap-2 small fw-bold"
                style={{ backgroundColor: "var(--peach)" }}
              >
                <Info size={18} />
                Questions are locked because {attemptCount} student(s) have
                already attempted this quiz. You can still update the title,
                description, and cover image.
              </div>
            )}

            <div className="d-flex flex-column gap-3">
              {questions.map((q, idx) => (
                <QuestionEditor
                  key={q.id || idx}
                  question={q}
                  index={idx}
                  totalQuestions={questions.length}
                  disabled={questionsLocked}
                  errors={errors.questions?.[idx]}
                  onChange={(updated) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? updated : item)),
                    )
                  }
                  onRemove={() =>
                    setQuestions((prev) => prev.filter((_, i) => i !== idx))
                  }
                  onMove={moveQuestion}
                />
              ))}
            </div>
          </div>

          {/* Save / Publish Actions */}
          <Card
            tint="paper"
            className="p-3 p-md-4 d-flex flex-wrap justify-content-between align-items-center gap-3"
          >
            <div className="small fw-bold text-body-secondary">
              Total Marks:{" "}
              <span className="font-mono-num text-dark">
                {questions.reduce((s, q) => s + (Number(q.marks) || 1), 0)}
              </span>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button
                variant="surface"
                loading={saving}
                onClick={() => handleSave(false)}
              >
                <Save size={17} />{" "}
                {questionsLocked ? "Save changes" : "Save as Draft"}
              </Button>
              <Button
                variant="primary"
                loading={saving}
                disabled={questionsLocked}
                onClick={() => handleSave(true)}
              >
                <Globe size={17} /> Save &amp; Publish
              </Button>
            </div>
          </Card>
        </div>
      )}
    </PageShell>
  );
}
