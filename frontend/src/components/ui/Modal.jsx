import { useEffect, useRef, useId } from "react";
import { X } from "lucide-react";

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer = null,
  size = "md",
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const focusables = () => [
      ...(dialogRef.current?.querySelectorAll(
        'button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]',
      ) || []),
    ];
    focusables()[0]?.focus();
    const handleKey = (e) => {
      if (e.key === "Tab") {
        const items = focusables(),
          first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
        if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const maxWidth = size === "sm" ? "420px" : size === "lg" ? "680px" : "520px";

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{
        backgroundColor: "rgba(22, 22, 29, 0.55)",
        zIndex: 1060,
      }}
      role="dialog"
      aria-modal="true"
      ref={dialogRef}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="qf-card w-100 p-4 qf-page-enter"
        style={{ maxWidth, maxHeight: "90vh", overflowY: "auto" }}
      >
        <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
          <h2 id={titleId} className="h4 m-0">
            {title}
          </h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="qf-btn qf-btn-surface qf-btn-sm px-2"
            >
              <X size={18} />
            </button>
          )}
        </div>
        <div>{children}</div>
        {footer && (
          <div className="d-flex flex-wrap justify-content-end gap-2 mt-4 pt-3 border-top border-2 border-dark">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
