import ImageUpload from "../upload/ImageUpload";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import Badge from "../ui/Badge";
import OptionInput from "./OptionInput";

export default function QuestionEditor({
  question,
  index,
  totalQuestions,
  disabled,
  errors = {},
  onChange,
  onRemove,
  onMove,
}) {
  const handleOptionText = (optIdx, text) => {
    const nextOptions = question.options.map((opt, i) =>
      i === optIdx ? { ...opt, text } : opt,
    );
    onChange({ ...question, options: nextOptions });
  };

  const handleSelectCorrect = (optIdx) => {
    const nextOptions = question.options.map((opt, i) => ({
      ...opt,
      is_correct: i === optIdx,
    }));
    onChange({ ...question, options: nextOptions });
  };

  const handleAddOption = () => {
    if (question.options.length >= 6) return;
    onChange({
      ...question,
      options: [...question.options, { text: "", is_correct: false }],
    });
  };

  const handleRemoveOption = (optIdx) => {
    if (question.options.length <= 2) return;
    const nextOptions = question.options.filter((_, i) => i !== optIdx);
    if (!nextOptions.some((o) => o.is_correct)) {
      nextOptions[0] = { ...nextOptions[0], is_correct: true };
    }
    onChange({ ...question, options: nextOptions });
  };

  return (
    <div className="qf-card p-3 p-md-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <Badge tone="sun">Question {index + 1}</Badge>
          {errors.correct && <Badge tone="rose">{errors.correct}</Badge>}
        </div>

        <div className="d-flex align-items-center gap-2">
          <label className="d-inline-flex align-items-center gap-1 small fw-bold">
            Marks
            <input
              type="number"
              min={1}
              max={100}
              disabled={disabled}
              className="form-control form-control-sm font-mono-num"
              style={{ width: "72px", minHeight: "36px" }}
              value={question.marks}
              onChange={(e) =>
                onChange({
                  ...question,
                  marks: Math.max(1, Number(e.target.value) || 1),
                })
              }
            />
          </label>

          {!disabled && (
            <>
              <button
                type="button"
                className="qf-btn qf-btn-surface qf-btn-sm px-2"
                disabled={index === 0}
                onClick={() => onMove(index, index - 1)}
                aria-label={`Move question ${index + 1} up`}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                className="qf-btn qf-btn-surface qf-btn-sm px-2"
                disabled={index === totalQuestions - 1}
                onClick={() => onMove(index, index + 1)}
                aria-label={`Move question ${index + 1} down`}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="qf-btn qf-btn-rose qf-btn-sm px-2"
                disabled={totalQuestions <= 1}
                onClick={onRemove}
                aria-label={`Delete question ${index + 1}`}
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-bold">Question Prompt</label>
        <textarea
          rows={2}
          disabled={disabled}
          className={`form-control ${errors.text ? "is-invalid" : ""}`}
          placeholder="Ask a clear question..."
          value={question.text}
          onChange={(e) => onChange({ ...question, text: e.target.value })}
        />
        {errors.text && (
          <div className="invalid-feedback d-block fw-bold">{errors.text}</div>
        )}
      </div>

      <div className="d-flex flex-column gap-2">
        <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center">
          <span className="small fw-bold text-body-secondary">
            Options (click letter button to mark the 1 correct answer)
          </span>
          {!disabled && question.options.length < 6 && (
            <button
              type="button"
              onClick={handleAddOption}
              className="qf-btn qf-btn-surface qf-btn-sm"
            >
              <Plus size={14} />
              Add Option
            </button>
          )}
        </div>

        {question.options.map((opt, optIdx) => (
          <OptionInput
            key={optIdx}
            option={opt}
            optionIndex={optIdx}
            questionIndex={index}
            canRemove={question.options.length > 2}
            disabled={disabled}
            error={errors.options?.[optIdx]}
            onChangeText={(txt) => handleOptionText(optIdx, txt)}
            onSelectCorrect={() => handleSelectCorrect(optIdx)}
            onRemove={() => handleRemoveOption(optIdx)}
          />
        ))}
        {errors.optionsSummary && (
          <div className="text-danger small fw-bold mt-1">
            {errors.optionsSummary}
          </div>
        )}
      </div>
      {!disabled && (
        <ImageUpload
          label="Question image"
          value={question.image}
          path={
            question.id ? `/teacher/questions/${question.id}/image/` : undefined
          }
          onFile={
            question.id
              ? undefined
              : (file, image) =>
                  onChange({ ...question, pendingImage: file, image })
          }
          onChange={(image) => onChange({ ...question, image })}
        />
      )}
    </div>
  );
}
