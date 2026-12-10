import { ArrowRight, CheckCircle2, Check, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../../components/layout/PageShell";
import { useAuth } from "../../hooks/useAuth";

export default function Landing() {
  const { isAuthenticated, user } = useAuth();
  return (
    <PageShell showFooter>
      <section className="qf-hero" aria-labelledby="hero-title">
        <div>
          <span className="qf-eyebrow">Made for the classroom</span>
          <h1 id="hero-title">
            Less busywork.
            <br />
            More learning.
          </h1>
          <p className="qf-hero-copy mb-4">
            Create thoughtful quizzes, take them at your pace within the timer,
            and turn instant feedback into your next step forward.
          </p>
          <div className="d-flex flex-wrap gap-3">
            {isAuthenticated ? (
              <Link
                to={user?.role === "teacher" ? "/teacher" : "/student"}
                className="qf-btn qf-btn-primary qf-btn-lg"
              >
                Go to your dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link
                  to="/register?role=student"
                  className="qf-btn qf-btn-primary qf-btn-lg"
                >
                  I’m a student <ArrowRight size={18} />
                </Link>
                <Link
                  to="/register?role=teacher"
                  className="qf-btn qf-btn-surface qf-btn-lg"
                >
                  I’m a teacher
                </Link>
              </>
            )}
          </div>
          <p className="small text-body-secondary mt-4 mb-0">
            Timed fairly. Saved automatically. Graded instantly.
          </p>
        </div>
        <div className="qf-card qf-preview" aria-label="Example quiz preview">
          <div className="qf-preview-label">
            <span className="small fw-bold">A moment of discovery</span>
            <span className="small font-mono-num d-inline-flex align-items-center gap-2">
              <Clock size={15} />
              08:42
            </span>
          </div>
          <p className="qf-eyebrow">Biology · Question 3 of 5</p>
          <h2 className="h3">
            Which part of a plant absorbs water from the soil?
          </h2>
          <div className="qf-preview-option">
            <span className="small text-body-secondary">A</span> The leaves
          </div>
          <div className="qf-preview-option selected">
            <span className="small text-body-secondary">B</span> The roots{" "}
            <CheckCircle2 size={18} className="ms-auto" />
          </div>
          <div className="qf-preview-option">
            <span className="small text-body-secondary">C</span> The flowers
          </div>
          <div className="d-flex flex-wrap gap-2 justify-content-between align-items-center mt-4 small text-body-secondary">
            <span>
              <Check size={15} /> Answer saved
            </span>
            <span>Quiz preview</span>
          </div>
        </div>
      </section>
      <section className="qf-steps" aria-labelledby="steps-title">
        <span className="qf-eyebrow">Simple from the start</span>
        <h2 id="steps-title" className="mt-2">
          From a good question to a clearer picture.
        </h2>
        <div className="qf-step-grid">
          <article className="qf-step">
            <span className="qf-step-number font-mono-num">01 / CREATE</span>
            <h3>Make it your own.</h3>
            <p>
              Add your questions, choose a time limit, and publish when you’re
              ready. Start from scratch or import a CSV.
            </p>
          </article>
          <article className="qf-step">
            <span className="qf-step-number font-mono-num">02 / TAKE PART</span>
            <h3>One quiz. Your full focus.</h3>
            <p>
              A clear timer and automatic answer saving keep you on track.
              Refreshing brings you back to where you left off.
            </p>
          </article>
          <article className="qf-step">
            <span className="qf-step-number font-mono-num">03 / LEARN</span>
            <h3>Know what comes next.</h3>
            <p>
              Review your answers right away. See what went well and which
              subjects could use a little more practice.
            </p>
          </article>
        </div>
      </section>
    </PageShell>
  );
}
