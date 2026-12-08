import { useState } from "react";
import { generateQuestions } from "../../api/aiApi";
import Modal from "../ui/Modal";
import QuestionEditor from "../quiz/QuestionEditor";
export default function AiGenerateModal({ open, onClose, onAdd }) {
  const [topic, setTopic] = useState(""),
    [difficulty, setDifficulty] = useState("Medium"),
    [count, setCount] = useState(3),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [drafts, setDrafts] = useState([]),
    [selected, setSelected] = useState({});
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Generate questions with AI"
      size="lg"
    >
      <p>AI-generated, please review before publishing.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const data = await generateQuestions({
              topic,
              difficulty,
              count: Number(count),
            });
            setDrafts(
              data.questions.map((q) => ({
                text: q.question,
                marks: q.marks,
                options: q.options.map((text, i) => ({
                  text,
                  is_correct: i === q.correct_index,
                })),
              })),
            );
            setSelected({});
          } catch (error) {
            setError(error.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="form-label">
          Topic
          <input
            required
            minLength={3}
            maxLength={200}
            className="form-control"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </label>
        <label className="form-label">
          Difficulty
          <select
            className="form-select"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            {["Easy", "Medium", "Hard"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="form-label">
          Question count
          <input
            type="number"
            min={1}
            max={10}
            required
            className="form-control"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </label>
        <button className="qf-btn qf-btn-primary mb-3" disabled={busy}>
          {busy ? "Generating drafts…" : "Generate drafts"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {drafts.map((q, i) => (
        <div key={i} className="mb-3">
          <label>
            <input
              type="checkbox"
              checked={Boolean(selected[i])}
              onChange={(e) =>
                setSelected({ ...selected, [i]: e.target.checked })
              }
            />{" "}
            Add this question
          </label>
          <QuestionEditor
            question={q}
            index={i}
            totalQuestions={drafts.length}
            onChange={(updated) =>
              setDrafts((prev) => prev.map((v, j) => (j === i ? updated : v)))
            }
            onMove={() => {}}
            onRemove={() => {
              setDrafts((prev) => prev.filter((_, j) => j !== i));
              setSelected({});
            }}
          />
        </div>
      ))}
      {drafts.length > 0 && (
        <button
          className="qf-btn qf-btn-sun"
          disabled={!Object.values(selected).some(Boolean)}
          onClick={() => {
            onAdd(drafts.filter((_, i) => selected[i]));
            setDrafts([]);
            onClose();
          }}
        >
          Add selected drafts
        </button>
      )}
    </Modal>
  );
}
