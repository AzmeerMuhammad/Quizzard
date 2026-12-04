import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../hooks/useToast';

const TOAST_STYLES = {
  success: { bg: 'var(--mint)', color: 'var(--ink)', Icon: CheckCircle2 },
  error: { bg: 'var(--rose)', color: '#FFFFFF', Icon: AlertTriangle },
  warning: { bg: 'var(--sun)', color: 'var(--ink)', Icon: AlertTriangle },
  info: { bg: 'var(--sky)', color: 'var(--ink)', Icon: Info },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="position-fixed top-0 end-0 p-3 d-flex flex-column gap-2"
      style={{ zIndex: 1080, maxWidth: '380px', width: '100%' }}
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
        const Icon = cfg.Icon;
        return (
          <div
            key={toast.id}
            role="status"
            className="qf-card p-3 d-flex align-items-center justify-content-between gap-2 qf-page-enter"
            style={{ backgroundColor: cfg.bg, color: cfg.color }}
          >
            <div className="d-flex align-items-center gap-2 fw-bold small">
              <Icon size={18} strokeWidth={2.4} style={{ flexShrink: 0 }} />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="btn p-1 border-0"
              style={{ color: cfg.color }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

