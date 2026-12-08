import { useState } from "react";
import Modal from "../ui/Modal";
import { parseCsv } from "../../utils/csv";
export default function CsvImportModal({ open, onClose, onAdd }) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState("");
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Import questions from CSV"
      size="lg"
    >
      <a href="/question-import-template.csv" download>
        Download template
      </a>
      <label className="form-label d-block mt-3">
        CSV file (max 1 MB, 200 rows)
        <input
          type="file"
          accept=".csv"
          className="form-control"
          onChange={async (e) => {
            try {
              const file = e.target.files[0];
              if (!file) return;
              if (file.size > 1048576) throw new Error("Maximum size is 1 MB.");
              setRows(parseCsv(await file.text()));
              setError("");
            } catch (error) {
              setError(error.message);
              setRows([]);
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="table-responsive">
        <table className="table">
          <thead>
            <tr>
              <th>Row</th>
              <th>Question</th>
              <th>Options A–D</th>
              <th>Correct</th>
              <th>Marks</th>
              <th>Validation</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.row}>
                <td>{row.row}</td>
                <td>{row.question}</td>
                <td>
                  {[
                    row.option_a,
                    row.option_b,
                    row.option_c,
                    row.option_d,
                  ].join(" / ")}
                </td>
                <td>{row.correct}</td>
                <td>{row.marks}</td>
                <td>{row.error || "Ready"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="qf-btn qf-btn-primary"
        disabled={!rows.length || rows.some((r) => r.error)}
        onClick={() => {
          onAdd(
            rows.map((row) => ({
              text: row.question,
              marks: Number(row.marks),
              options: "abcd"
                .split("")
                .map((letter) => ({
                  text: row["option_" + letter],
                  is_correct: row.correct.toLowerCase() === letter,
                }))
                .filter((o) => o.text),
            })),
          );
          setRows([]);
          onClose();
        }}
      >
        Add validated questions
      </button>
    </Modal>
  );
}
