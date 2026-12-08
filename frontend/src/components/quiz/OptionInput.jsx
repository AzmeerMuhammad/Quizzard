import { Check, Trash2 } from "lucide-react";

export default function OptionInput({
  option,
  optionIndex,
  questionIndex,
  canRemove,
  disabled,
  onChangeText,
  onSelectCorrect,
  onRemove,
  error,
}) {
  const letter = String.fromCharCode(65 + optionIndex);

  return (
    <div className="d-flex align-items-center gap-2">
      <button
        type="button"
        onClick={onSelectCorrect}
        disabled={disabled}
        aria-label={`Mark option ${letter} of question ${questionIndex + 1} as correct`}
        aria-pressed={option.is_correct}
        className="d-inline-flex align-items-center justify-content-center flex-shrink-0"
        style={{
          width: "44px",
          height: "44px",
          backgroundColor: option.is_correct ? "var(--mint)" : "var(--surface)",
          color: "var(--ink)",
          border: "2px solid var(--ink)",
          borderRadius: "10px",
          boxShadow: option.is_correct
            ? "1px 1px 0 var(--ink)"
            : "2px 2px 0 var(--ink)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        title={option.is_correct ? "Correct answer" : "Set as correct answer"}
      >
        {option.is_correct ? (
          <Check size={18} strokeWidth={3} />
        ) : (
          <span className="font-mono-num fw-bold">{letter}</span>
        )}
      </button>

      <input
        type="text"
        className={`form-control ${error ? "is-invalid" : ""}`}
        placeholder={`Option ${letter}`}
        value={option.text}
        disabled={disabled}
        onChange={(e) => onChangeText(e.target.value)}
        aria-label={`Question ${questionIndex + 1} Option ${letter}`}
      />

      {canRemove && !disabled && (
        <button
          type="button"
          onClick={onRemove}
          className="qf-btn qf-btn-surface qf-btn-sm px-2 flex-shrink-0"
          aria-label={`Remove option ${letter}`}
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
}
