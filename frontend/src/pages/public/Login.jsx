import { resendVerification } from "../../api/authApi";
import { KeyRound, LogIn } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { USE_MOCK } from "../../api/client";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = "Email is required.";
    if (!password) next.password = "Password is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
      showToast(`Welcome back, ${user.name}!`, "success");
      const fallback = user.role === "teacher" ? "/teacher" : "/student";
      const destination = location.state?.from?.pathname || fallback;
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = extractApiError(err, "Unable to log in.");
      setErrors({
        form: msg,
        unverified:
          err.code === "email_not_verified" ||
          err.response?.data?.code === "email_not_verified",
      });
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("password123");
    setErrors({});
  };

  return (
    <PageShell showFooter>
      <div className="row justify-content-center py-3 py-md-5">
        <div className="col-12 col-md-8 col-lg-5">
          <Card className="p-4 p-md-5">
            <div className="mb-4">
              <Badge tone="sky" className="mb-2">
                Welcome back
              </Badge>
              <h1 className="h2 mb-1">Log in to Quizzard</h1>
              <p className="small text-body-secondary m-0">
                Pick up right where you left off.
              </p>
            </div>

            {errors.form && (
              <div
                role="alert"
                className="p-3 mb-3 rounded-3 border border-2 border-dark fw-bold small"
                style={{ backgroundColor: "#f8e9eb", color: "var(--rose)" }}
              >
                {errors.form}
              </div>
            )}

            {errors.unverified && (
              <div className="mb-3">
                <button
                  className="qf-btn qf-btn-sun"
                  onClick={async () => {
                    try {
                      await resendVerification(email);
                      navigate(
                        "/check-inbox?email=" +
                          encodeURIComponent(email.trim()),
                        {
                          state: { emailDelivery: "sent", sentAt: Date.now() },
                        },
                      );
                    } catch (error) {
                      showToast(error.message, "error");
                    }
                  }}
                >
                  Resend verification email
                </button>
              </div>
            )}
            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label
                  htmlFor="login-email"
                  className="form-label fw-bold small"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  className={`form-control ${errors.email ? "is-invalid" : ""}`}
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.email}
                  </div>
                )}
              </div>

              <div className="mb-4">
                <label
                  htmlFor="login-password"
                  className="form-label fw-bold small"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  className={`form-control ${errors.password ? "is-invalid" : ""}`}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {errors.password && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.password}
                  </div>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-100"
                loading={submitting}
              >
                <LogIn size={18} />
                Log in
              </Button>
            </form>

            {USE_MOCK && (
              <div className="mt-4 pt-3 border-top border-2 border-dark">
                <div className="d-flex align-items-center gap-1 small fw-bold mb-2">
                  <KeyRound size={14} /> Quick Demo Accounts (Mock Mode)
                </div>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="qf-btn qf-btn-surface qf-btn-sm"
                    onClick={() => fillDemo("aisha@student.edu")}
                  >
                    Student: Aisha
                  </button>
                  <button
                    type="button"
                    className="qf-btn qf-btn-surface qf-btn-sm"
                    onClick={() => fillDemo("maya@quizzard.edu")}
                  >
                    Teacher: Prof. Maya
                  </button>
                </div>
              </div>
            )}

            <p className="small text-center mt-4 mb-0">
              New here?{" "}
              <Link to="/register" className="fw-bold">
                Create an account
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
