import { Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer
      className="border-top border-2 border-dark mt-auto"
      style={{ backgroundColor: 'var(--surface)' }}
    >
      <div className="container py-4 d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-2">
          <span
            className="d-inline-flex align-items-center justify-content-center"
            style={{
              width: '28px',
              height: '28px',
              backgroundColor: 'var(--sun)',
              border: '2px solid var(--ink)',
              borderRadius: '8px',
            }}
          >
            <Zap size={15} strokeWidth={2.5} />
          </span>
          <span className="font-display fw-bold">QuizForge</span>
          <span className="text-body-secondary small">
            — Server-timed exams &amp; instant analytics
          </span>
        </div>
        <div className="d-flex align-items-center gap-3 small fw-medium">
          <Link to="/login" className="text-dark">
            Login
          </Link>
          <Link to="/register" className="text-dark">
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}

