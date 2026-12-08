import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verifyEmail } from "../../api/authApi";
import PageShell from "../../components/layout/PageShell";
import Card from "../../components/ui/Card";
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState({
    message: "Verifying your email…",
    success: false,
  });
  useEffect(() => {
    let active = true;
    verifyEmail(token)
      .then(() => {
        if (active)
          setState({
            message: "You're verified. Log in to continue.",
            success: true,
          });
      })
      .catch((error) => {
        if (active) setState({ message: error.message, success: false });
      });
    return () => {
      active = false;
    };
  }, [token]);
  return (
    <PageShell>
      <Card className="p-4">
        <h1>Email verification</h1>
        <p role="status">{state.message}</p>
        <Link to={state.success ? "/login" : "/check-inbox"}>
          {state.success ? "Log in" : "Resend verification email"}
        </Link>
      </Card>
    </PageShell>
  );
}
