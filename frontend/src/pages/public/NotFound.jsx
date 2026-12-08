import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import PageShell from "../../components/layout/PageShell";
import Badge from "../../components/ui/Badge";
import Card from "../../components/ui/Card";

export default function NotFound() {
  return (
    <PageShell showFooter>
      <div className="row justify-content-center py-5">
        <div className="col-12 col-md-8 col-lg-6">
          <Card tint="peach" className="p-4 p-md-5 text-center">
            <div className="mb-3">
              <Badge tone="sun">404 — Off the syllabus</Badge>
            </div>
            <h1 className="display-3 font-mono-num fw-bold mb-2">404</h1>
            <h2 className="h3 mb-2">
              This page wandered out of the exam hall.
            </h2>
            <p className="text-body-secondary mb-4">
              Double-check the URL or head back to the main lobby before the
              timer starts.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link to="/" className="qf-btn qf-btn-primary">
                <ArrowLeft size={18} />
                Back Home
              </Link>
              <Link to="/login" className="qf-btn qf-btn-surface">
                <Compass size={18} />
                Log in
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
