import { Link } from "react-router-dom";
export default function Footer() {
  return (
    <footer className="qf-footer mt-auto">
      <div className="container qf-footer-content">
        <div className="qf-footer-brand">
          <strong>Quizzard</strong>
          <span className="small text-body-secondary">
            A little more clarity. A better way to learn.
          </span>
        </div>
        <nav className="d-flex gap-3 small" aria-label="Footer">
          <Link to="/login">Log in</Link>
          <Link to="/register">Create an account</Link>
        </nav>
      </div>
    </footer>
  );
}
