import { Flag } from "lucide-react";

export default function QuestionPalette({
  questions,
  currentIndex,
  answersMap,
  flaggedSet,
  onSelect,
}) {
  return (
    <div className="qf-card p-3">
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="font-display fw-bold small text-uppercase">
          Question Palette
        </span>
        <span className="font-mono-num small fw-bold text-body-secondary">
          {Object.keys(answersMap).length}/{questions.length}
        </span>
      </div>

      <div className="d-flex flex-wrap gap-2">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = Boolean(answersMap[q.id]);
          const isFlagged = flaggedSet.has(q.id);

          let bg = "var(--surface)";
          let color = "var(--ink)";
          if (isCurrent) {
            bg = "var(--primary)";
            color = "#FFFFFF";
          } else if (isAnswered) {
            bg = "var(--mint)";
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(idx)}
              aria-label={`Jump to question ${idx + 1}${isAnswered ? ", answered" : ""}${
                isFlagged ? ", flagged for review" : ""
              }`}
              className="position-relative d-inline-flex align-items-center justify-content-center font-mono-num fw-bold"
              style={{
                width: "42px",
                height: "42px",
                backgroundColor: bg,
                color,
                border: "2px solid var(--ink)",
                borderRadius: "10px",
                boxShadow: isCurrent
                  ? "1px 1px 0 var(--ink)"
                  : "2px 2px 0 var(--ink)",
                transform: isCurrent ? "translate(1px, 1px)" : "none",
              }}
            >
              {idx + 1}
              {isFlagged && (
                <span
                  aria-hidden="true"
                  className="position-absolute d-flex align-items-center justify-content-center"
                  style={{
                    top: "-6px",
                    right: "-6px",
                    width: "18px",
                    height: "18px",
                    backgroundColor: "var(--sun)",
                    color: "var(--ink)",
                    border: "2px solid var(--ink)",
                    borderRadius: "50%",
                  }}
                >
                  <Flag size={9} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="d-flex flex-wrap gap-3 mt-3 pt-2 border-top border-2 border-dark small text-body-secondary">
        <span className="d-inline-flex align-items-center gap-1">
          <span
            style={{
              width: 12,
              height: 12,
              backgroundColor: "var(--mint)",
              border: "1.5px solid var(--ink)",
              borderRadius: 4,
              display: "inline-block",
            }}
          />
          Answered
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <span
            style={{
              width: 12,
              height: 12,
              backgroundColor: "var(--surface)",
              border: "1.5px solid var(--ink)",
              borderRadius: 4,
              display: "inline-block",
            }}
          />
          Unanswered
        </span>
        <span className="d-inline-flex align-items-center gap-1">
          <Flag size={12} color="var(--accent)" />
          Flagged
        </span>
      </div>
    </div>
  );
}
