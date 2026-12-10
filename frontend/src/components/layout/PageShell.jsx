import Footer from "./Footer";
import Navbar from "./Navbar";
import { useAuth } from "../../hooks/useAuth";

export default function PageShell({
  children,
  showSidebar = false,
  showFooter = false,
  containerClass = "container py-4",
}) {
  const { isAuthenticated } = useAuth();
  return (
    <div
      className={`d-flex flex-column min-vh-100 ${isAuthenticated ? "qf-authenticated" : ""}`}
    >
      <Navbar />
      <main className="qf-main-shell flex-grow-1">
        <div
          className={`${containerClass} ${showSidebar ? "qf-workspace" : ""}`}
        >
          <div className="min-w-0 qf-page-enter">{children}</div>
        </div>
      </main>
      {showFooter && <Footer />}
    </div>
  );
}
