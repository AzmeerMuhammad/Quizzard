import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer = null,
  size = 'md',
}) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const maxWidth = size === 'sm' ? '420px' : size === 'lg' ? '680px' : '520px';

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{
        backgroundColor: 'rgba(22, 22, 29, 0.55)',
        zIndex: 1060,
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qf-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="qf-card w-100 p-4 qf-page-enter"
        style={{ maxWidth, maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
          <h2 id="qf-modal-title" className="h4 m-0">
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

