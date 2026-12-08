export default function ProgressBar({
  value = 0,
  max = 100,
  label = "",
  color = "var(--mint)",
}) {
  const pct =
    max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;

  return (
    <div className="w-100">
      {label && (
        <div className="d-flex justify-content-between align-items-center mb-1 small fw-bold">
          <span>{label}</span>
          <span className="font-mono-num">{pct}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-100 overflow-hidden"
        style={{
          height: "16px",
          backgroundColor: "var(--surface)",
          border: "2px solid var(--ink)",
          borderRadius: "999px",
          boxShadow: "2px 2px 0 var(--ink)",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            backgroundColor: color,
            borderRight: pct > 0 && pct < 100 ? "2px solid var(--ink)" : "none",
            transition: "width 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)",
          }}
        />
      </div>
    </div>
  );
}
