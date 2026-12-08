import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";
import { useAuth } from "../../hooks/useAuth";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();

  return (
    <PageShell showFooter>
      {/* Asymmetric Neo-Brutalist Hero */}
      <section className="py-3 py-md-5">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="mb-3 d-flex flex-wrap gap-2">
              <Badge tone="sun">Server-Enforced Timers</Badge>
              <Badge tone="lilac">One Attempt Per Student</Badge>
            </div>
            <h1
              className="mb-3"
              style={{ fontSize: "var(--text-hero)", lineHeight: 1.04 }}
            >
              Timed quizzes that grade themselves and{" "}
              <span
                className="px-2 d-inline-block"
                style={{
                  backgroundColor: "var(--sun)",
                  border: "2px solid var(--ink)",
                  borderRadius: "10px",
                }}
              >
                never blink.
              </span>
            </h1>
            <p
              className="text-body-secondary mb-4"
              style={{ fontSize: "var(--text-lg)", maxWidth: "540px" }}
            >
              Built for classrooms that care about fairness. Teachers craft
              timed assessments with instant analytics; students get one clean
              shot with autosave and immediate feedback.
            </p>

            {isAuthenticated ? (
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to={user?.role === "teacher" ? "/teacher" : "/student"}
                  className="qf-btn qf-btn-primary qf-btn-lg"
                >
                  Open{" "}
                  {user?.role === "teacher" ? "Teacher Studio" : "Student Hub"}
                  <ArrowRight size={19} />
                </Link>
              </div>
            ) : (
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to="/register?role=student"
                  className="qf-btn qf-btn-primary qf-btn-lg"
                >
                  <GraduationCap size={20} />
                  I&apos;m a student
                </Link>
                <Link
                  to="/register?role=teacher"
                  className="qf-btn qf-btn-accent qf-btn-lg"
                >
                  <UserCheck size={20} />
                  I&apos;m a teacher
                </Link>
                <Link to="/login" className="qf-btn qf-btn-surface qf-btn-lg">
                  Log in
                </Link>
              </div>
            )}
          </div>

          {/* Right: Playful live UI preview card (flat solid blocks) */}
          <div className="col-12 col-lg-5">
            <div className="qf-card qf-tint-sky p-4">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <Badge tone="neutral">Live Exam Preview</Badge>
                <div
                  className="px-3 py-1 font-mono-num fw-bold"
                  style={{
                    backgroundColor: "var(--sun)",
                    border: "2px solid var(--ink)",
                    borderRadius: "999px",
                  }}
                >
                  08:42
                </div>
              </div>

              <div className="qf-card p-3 mb-3">
                <div className="small fw-bold text-body-secondary mb-1">
                  QUESTION 03 OF 05
                </div>
                <div className="fw-bold mb-3">
                  Which constraint prevents duplicate attempts at the database
                  layer?
                </div>
                <div className="d-flex flex-column gap-2">
                  <div
                    className="p-2 px-3 rounded-3 border border-2 border-dark small fw-medium"
                    style={{ backgroundColor: "var(--surface)" }}
                  >
                    A. CHECK (count = 1)
                  </div>
                  <div
                    className="p-2 px-3 rounded-3 border border-2 border-dark small fw-bold d-flex justify-content-between align-items-center"
                    style={{ backgroundColor: "var(--mint)" }}
                  >
                    <span>B. UNIQUE (student_id, quiz_id)</span>
                    <CheckCircle2 size={16} />
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center justify-content-between small fw-bold">
                <span className="d-inline-flex align-items-center gap-1">
                  <ShieldCheck size={16} /> Autosaved to server
                </span>
                <span className="font-mono-num">80% avg pass</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — Staggered 3-Step Strip */}
      <section className="py-4 py-md-5">
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-2 mb-4">
          <div>
            <Badge tone="peach" className="mb-2">
              How it works
            </Badge>
            <h2 className="m-0" style={{ fontSize: "var(--text-2xl)" }}>
              Three steps from draft to insight.
            </h2>
          </div>
          <p className="text-body-secondary m-0 small fw-medium">
            No cluttered menus. Everything fits in one focused flow.
          </p>
        </div>

        <div className="row g-4 align-items-stretch">
          <div className="col-12 col-md-4">
            <Card
              tint="lilac"
              className="h-100 d-flex flex-column justify-content-between"
            >
              <div>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span
                    className="font-mono-num fw-bold px-2 py-1"
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "2px solid var(--ink)",
                      borderRadius: "8px",
                    }}
                  >
                    01
                  </span>
                  <Sparkles size={22} />
                </div>
                <h3 className="h4 mb-2">Teachers build &amp; publish</h3>
                <p className="small text-body-secondary m-0">
                  Add questions with 2–6 options, assign marks, set an
                  open/close window, and publish when every question passes
                  validation.
                </p>
              </div>
            </Card>
          </div>

          <div className="col-12 col-md-4 mt-md-4">
            <Card
              tint="peach"
              className="h-100 d-flex flex-column justify-content-between"
            >
              <div>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span
                    className="font-mono-num fw-bold px-2 py-1"
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "2px solid var(--ink)",
                      borderRadius: "8px",
                    }}
                  >
                    02
                  </span>
                  <Clock size={22} />
                </div>
                <h3 className="h4 mb-2">Students race the clock once</h3>
                <p className="small text-body-secondary m-0">
                  Refresh mid-quiz? Your answers and exact server deadline
                  resume seamlessly. Try a second attempt? Blocked cleanly.
                </p>
              </div>
            </Card>
          </div>

          <div className="col-12 col-md-4">
            <Card
              tint="mint"
              className="h-100 d-flex flex-column justify-content-between"
            >
              <div>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <span
                    className="font-mono-num fw-bold px-2 py-1"
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "2px solid var(--ink)",
                      borderRadius: "8px",
                    }}
                  >
                    03
                  </span>
                  <BarChart3 size={22} />
                </div>
                <h3 className="h4 mb-2">Instant grades &amp; charts</h3>
                <p className="small text-body-secondary m-0">
                  Students get a full answer review right after submission.
                  Teachers see score buckets and per-question difficulty.
                </p>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
