import { GraduationCap, UserCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { extractApiError } from "../../utils/formatters";

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialRole =
    searchParams.get("role") === "teacher" ? "teacher" : "student";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(initialRole);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = "Full name is required.";
    if (!email.trim() || !email.includes("@"))
      next.email = "Enter a valid email address.";
    if (!password || password.length < 6)
      next.password = "Password must be at least 6 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      navigate("/check-inbox?email=" + encodeURIComponent(email.trim()), {
        replace: true,
        state: {
          emailDelivery: result.email_delivery || "sent",
          sentAt: Date.now(),
          message: result.detail,
        },
      });
    } catch (err) {
      const msg = extractApiError(err, "Registration failed.");
      setErrors({ form: msg });
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageShell showFooter>
      <div className="row justify-content-center py-3 py-md-4">
        <div className="col-12 col-md-9 col-lg-6">
          <Card className="p-4 p-md-5">
            <div className="mb-4">
              <Badge tone="sun" className="mb-2">
                Get started
              </Badge>
              <h1 className="h2 mb-1">Create your account</h1>
              <p className="small text-body-secondary m-0">
                Choose your role first so we set up the right workspace.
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

            <form onSubmit={handleSubmit} noValidate>
              {/* Two large selectable Role Cards */}
              <div className="mb-4">
                <span className="form-label fw-bold small d-block mb-2">
                  I am joining as a
                </span>
                <div className="row g-3">
                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => setRole("student")}
                      aria-pressed={role === "student"}
                      className="qf-role-card w-100 text-start p-3 rounded-4"
                    >
                      <GraduationCap
                        size={26}
                        strokeWidth={2.3}
                        className="mb-2"
                      />
                      <div className="font-display fw-bold">Student</div>
                      <div className="small text-body-secondary">
                        Take timed quizzes &amp; review scores
                      </div>
                    </button>
                  </div>

                  <div className="col-6">
                    <button
                      type="button"
                      onClick={() => setRole("teacher")}
                      aria-pressed={role === "teacher"}
                      className="qf-role-card w-100 text-start p-3 rounded-4"
                    >
                      <UserCheck size={26} strokeWidth={2.3} className="mb-2" />
                      <div className="font-display fw-bold">Teacher</div>
                      <div className="small text-body-secondary">
                        Create quizzes &amp; inspect analytics
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="reg-name" className="form-label fw-bold small">
                  Full name
                </label>
                <input
                  id="reg-name"
                  autoComplete="name"
                  type="text"
                  className={`form-control ${errors.name ? "is-invalid" : ""}`}
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && (
                  <div className="invalid-feedback d-block fw-bold">
                    {errors.name}
                  </div>
                )}
              </div>

              <div className="mb-3">
                <label htmlFor="reg-email" className="form-label fw-bold small">
                  Email address
                </label>
                <input
                  id="reg-email"
                  autoComplete="email"
                  type="email"
                  className={`form-control ${errors.email ? "is-invalid" : ""}`}
                  placeholder="alex@university.edu"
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
                  htmlFor="reg-password"
                  className="form-label fw-bold small"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  autoComplete="new-password"
                  type="password"
                  className={`form-control ${errors.password ? "is-invalid" : ""}`}
                  placeholder="At least 6 characters"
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
                <UserPlus size={18} />
                Create {role === "teacher" ? "Teacher" : "Student"} Account
              </Button>
            </form>

            <p className="small text-center mt-4 mb-0">
              Already have an account?{" "}
              <Link to="/login" className="fw-bold">
                Log in
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
