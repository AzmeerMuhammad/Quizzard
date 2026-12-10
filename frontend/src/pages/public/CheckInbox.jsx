import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Mail } from "lucide-react";
import { resendVerification } from "../../api/authApi";
import { USE_MOCK } from "../../api/client";
import PageShell from "../../components/layout/PageShell";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

export default function CheckInbox() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const [email, setEmail] = useState(params.get("email") || "");
  const [cooldownUntil, setCooldownUntil] = useState(() =>
    state?.emailDelivery && state.emailDelivery !== "failed"
      ? (state.sentAt || Date.now()) + 60000
      : 0,
  );
  const [now, setNow] = useState(Date.now);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    state?.message ||
      "Enter your email to request a verification link. Check your inbox and spam folder after sending.",
  );
  const cooldown = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const resend = async (event) => {
    event.preventDefault();
    if (sending || cooldown > 0) return;
    setSending(true);
    setError("");
    try {
      const result = await resendVerification(email.trim().toLowerCase());
      setMessage(result.detail);
      const time = Date.now();
      setNow(time);
      setCooldownUntil(time + 60000);
    } catch (error) {
      setError(error.message);
    } finally {
      setSending(false);
    }
  };
  return (
    <PageShell showFooter>
      <Card className="qf-auth-panel">
        <Mail size={28} className="mb-3" />
        <h1 className="h2">Check your inbox</h1>
        <p role="status" className="text-body-secondary">
          {message}
        </p>
        {state?.emailDelivery === "console" && !USE_MOCK && (
          <p className="small qf-tint-paper p-3 rounded-3">
            Local development: email delivery is set to console. Open the
            verification link printed in the Django terminal. The site
            administrator must configure SMTP to deliver emails to inboxes.
          </p>
        )}
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        <form onSubmit={resend}>
          <label className="form-label" htmlFor="verification-email">
            Email address
          </label>
          <input
            id="verification-email"
            type="email"
            autoComplete="email"
            required
            className="form-control mb-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button
            type="submit"
            className="w-100"
            disabled={cooldown > 0}
            loading={sending}
          >
            {cooldown > 0
              ? `Resend in ${cooldown}s`
              : "Resend verification email"}
          </Button>
        </form>
        <p className="small mt-4 mb-0">
          <Link to="/login">Back to log in</Link>
        </p>
        {USE_MOCK && (
          <p className="small mt-4 mb-0">
            Offline demo:{" "}
            <Link
              to={
                "/verify-email?token=" +
                encodeURIComponent("mock:" + email.trim().toLowerCase())
              }
            >
              Simulate clicking the email link
            </Link>
          </p>
        )}
      </Card>
    </PageShell>
  );
}
