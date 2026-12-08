import { useEffect, useRef, useState } from "react";
import { formatSecondsClock } from "../../utils/formatters";

/**
 * Circular SVG countdown timer that transitions from primary blue -> sun -> rose,
 * pulses gently under 60 seconds, and announces warnings via an ARIA live region.
 */
export default function TimerRing({
  secondsLeft,
  totalSeconds,
  isWarning,
  isUrgent,
}) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(1, totalSeconds || 60);
  const progress = Math.min(1, Math.max(0, secondsLeft / safeTotal));
  const strokeDashoffset = circumference * (1 - progress);

  const ringColor = isUrgent
    ? "var(--rose)"
    : isWarning
      ? "var(--sun)"
      : "var(--primary)";

  const [announcement, setAnnouncement] = useState("");
  const announced3Min = useRef(false);
  const announced1Min = useRef(false);

  useEffect(() => {
    if (secondsLeft <= 180 && secondsLeft > 60 && !announced3Min.current) {
      announced3Min.current = true;
      setAnnouncement("3 minutes remaining.");
    }
    if (secondsLeft <= 60 && secondsLeft > 0 && !announced1Min.current) {
      announced1Min.current = true;
      setAnnouncement("Less than 1 minute remaining! Clock is ticking.");
    }
  }, [secondsLeft]);

  return (
    <div
      className={`d-inline-flex align-items-center gap-2 px-3 py-1 ${
        isUrgent ? "qf-timer-urgent" : ""
      }`}
      style={{
        backgroundColor: isUrgent
          ? "#FFE5E6"
          : isWarning
            ? "#FFF5D6"
            : "var(--surface)",
        border: "2px solid var(--ink)",
        borderRadius: "14px",
        boxShadow: "3px 3px 0 var(--ink)",
      }}
    >
      <svg width="64" height="64" viewBox="0 0 68 68" aria-hidden="true">
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="#E7E0D3"
          strokeWidth="6"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 34 34)"
          style={{
            transition: "stroke-dashoffset 0.35s linear, stroke 0.25s ease",
          }}
        />
      </svg>
      <div>
        <div
          className="small fw-bold text-uppercase text-body-secondary"
          style={{ fontSize: "0.68rem" }}
        >
          {isUrgent ? "Hurry up" : "Time left"}
        </div>
        <div
          className="font-mono-num fw-bold fs-4 lh-1"
          style={{ color: isUrgent ? "var(--rose)" : "var(--ink)" }}
        >
          {formatSecondsClock(secondsLeft)}
        </div>
      </div>
      <span className="visually-hidden" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
