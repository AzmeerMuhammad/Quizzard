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
    loading: true,
  });
  useEffect(() => {
    let active = true;
    if (!token) {
      setState({
        message:
          "This link is missing its verification token. Request a new email below.",
        success: false,
        loading: false,
      });
      return;
    }
    setState({
      message: "Verifying your email…",
      success: false,
      loading: true,
    });
    verifyEmail(token)
      .then(() => {
        if (active)
          setState({
            message: "You're verified. Log in to continue.",
            success: true,
            loading: false,
          });
      })
      .catch((error) => {
        if (active)
          setState({ message: error.message, success: false, loading: false });
      });
    return () => {
      active = false;
    };
  }, [token]);
  return (
    <PageShell showFooter>
      <Card className="qf-auth-panel">
        <h1 className="h2">
          {state.success ? "You’re verified" : "Email verification"}
        </h1>
        <p role="status">{state.message}</p>
        {!state.loading && (
          <Link
            className="qf-btn qf-btn-primary"
            to={state.success ? "/login" : "/check-inbox"}
          >
            {state.success ? "Log in" : "Resend verification email"}
          </Link>
        )}
      </Card>
    </PageShell>
  );
}
