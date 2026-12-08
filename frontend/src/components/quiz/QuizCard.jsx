import { Award, Clock, HelpCircle, PlayCircle } from "lucide-react";
import { Link } from "react-router-dom";
import Badge from "../ui/Badge";
import Card from "../ui/Card";

const STATUS_CONFIG = {
  available: { label: "Available", tone: "mint" },
  in_progress: { label: "In Progress", tone: "sun" },
  completed: { label: "Completed", tone: "sky" },
  expired: { label: "Expired", tone: "rose" },
  upcoming: { label: "Opens Soon", tone: "lilac" },
};

const TINT_ROTATION = ["paper", "sky", "lilac", "peach"];

export default function QuizCard({ quiz, index = 0 }) {
  const status = STATUS_CONFIG[quiz.my_status] || STATUS_CONFIG.available;
  const headerTint = TINT_ROTATION[index % TINT_ROTATION.length];

  const renderAction = () => {
    if (quiz.my_status === "completed" && quiz.my_attempt_id) {
      return (
        <Link
          to={`/student/results/${quiz.my_attempt_id}`}
          className="qf-btn qf-btn-surface qf-btn-sm"
        >
          <Award size={16} />
          View Result
        </Link>
      );
    }
    if (quiz.my_status === "in_progress" && quiz.my_attempt_id) {
      return (
        <Link
          to={`/student/attempt/${quiz.my_attempt_id}`}
          className="qf-btn qf-btn-sun qf-btn-sm"
        >
          <PlayCircle size={16} />
          Resume Quiz
        </Link>
      );
    }
    if (quiz.my_status === "available") {
      return (
        <Link
          to={`/student/quizzes/${quiz.id}`}
          className="qf-btn qf-btn-primary qf-btn-sm"
        >
          <PlayCircle size={16} />
          View &amp; Start
        </Link>
      );
    }
    return (
      <Link
        to={`/student/quizzes/${quiz.id}`}
        className="qf-btn qf-btn-surface qf-btn-sm"
      >
        Details
      </Link>
    );
  };

  return (
    <Card
      interactive
      className="h-100 d-flex flex-column justify-content-between p-0 overflow-hidden"
    >
      <div>
        {quiz.cover_image && (
          <img
            src={quiz.cover_image}
            alt={quiz.title + " cover"}
            loading="lazy"
            className="quiz-cover"
          />
        )}
        <div
          className={`px-4 py-3 border-bottom border-2 border-dark d-flex align-items-center justify-content-between gap-2 qf-tint-${headerTint}`}
        >
          <Badge tone="neutral">{quiz.subject}</Badge>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        <div className="p-4 pb-3">
          <h3 className="h5 mb-2">{quiz.title}</h3>
          <Badge tone="lilac">{quiz.difficulty || "New"}</Badge>
          <p className="small text-body-secondary mb-3">
            {quiz.description || "Timed assessment with instant auto-grading."}
          </p>

          <div className="d-flex flex-wrap gap-3 small fw-medium">
            <span className="d-inline-flex align-items-center gap-1">
              <HelpCircle size={15} />
              <span className="font-mono-num fw-bold">
                {quiz.question_count}
              </span>{" "}
              Qs
            </span>
            <span className="d-inline-flex align-items-center gap-1">
              <Clock size={15} />
              <span className="font-mono-num fw-bold">
                {quiz.duration_minutes}m
              </span>
            </span>
            <span className="d-inline-flex align-items-center gap-1">
              <Award size={15} />
              <span className="font-mono-num fw-bold">
                {quiz.total_marks}
              </span>{" "}
              marks
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 pb-4 pt-2 d-flex align-items-center justify-content-between gap-2">
        <span className="small text-body-secondary text-truncate">
          By {quiz.teacher_name}
        </span>
        {renderAction()}
      </div>
    </Card>
  );
}
