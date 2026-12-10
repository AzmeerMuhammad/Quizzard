export default function EmptyState({
  title = "Nothing here yet",
  description = "Looks like this shelf is empty right now.",
  action = null,
}) {
  return (
    <div className="qf-card qf-tint-paper p-4 p-md-5 text-center d-flex flex-column align-items-center gap-3">
      {/* Custom friendly geometric neo-brutalist SVG illustration */}
      <svg
        width="96"
        height="84"
        viewBox="0 0 96 84"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="14"
          y="16"
          width="68"
          height="54"
          rx="12"
          fill="#edf2ef"
          stroke="#252c29"
          strokeWidth="2.5"
        />
        <rect
          x="22"
          y="8"
          width="52"
          height="50"
          rx="10"
          fill="#FFFFFF"
          stroke="#252c29"
          strokeWidth="2.5"
        />
        <circle
          cx="48"
          cy="31"
          r="10"
          fill="#c6a45a"
          stroke="#252c29"
          strokeWidth="2.5"
        />
        <path
          d="M34 49H62"
          stroke="#252c29"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div>
        <h3 className="h4 mb-1">{title}</h3>
        <p className="text-body-secondary m-0" style={{ maxWidth: "420px" }}>
          {description}
        </p>
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
