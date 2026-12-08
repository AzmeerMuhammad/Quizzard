import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { resendVerification } from "../../api/authApi";
import { USE_MOCK } from "../../api/client";
import PageShell from "../../components/layout/PageShell";
import Card from "../../components/ui/Card";
export default function CheckInbox() {
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [cooldown, setCooldown] = useState(60);
  const [message, setMessage] = useState(
    "We sent a link to your email. Check your inbox (and spam folder).",
  );
  useEffect(() => {
    const timer = setInterval(
      () => setCooldown((n) => Math.max(0, n - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <PageShell showFooter>
      <Card className="p-4">
        <h1>Check your inbox</h1>
        <p role="status">{message}</p>
        <label className="form-label">
          Email
          <input
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <div className="d-flex flex-wrap gap-3">
          <button
            className="qf-btn qf-btn-primary"
            disabled={cooldown > 0 || !email.includes("@")}
            onClick={async () => {
              try {
                const result = await resendVerification(email);
                setMessage(result.detail);
                setCooldown(60);
              } catch (error) {
                setMessage(error.message);
              }
            }}
          >
            Resend email{cooldown > 0 ? ` (${cooldown}s)` : ""}
          </button>
          <Link to="/login">Back to login</Link>
        </div>
        {USE_MOCK && (
          <p className="mt-4">
            Mock demo only:{" "}
            <Link
              to={"/verify-email?token=" + encodeURIComponent("mock:" + email)}
            >
              Simulate clicking the email link
            </Link>
          </p>
        )}
      </Card>
    </PageShell>
  );
}
