import Footer from "./Footer";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

export default function PageShell({
  children,
  showSidebar = false,
  showFooter = false,
  containerClass = "container py-4",
}) {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <main className="qf-main-shell flex-grow-1">
        <div className={containerClass}>
          {showSidebar ? (
            <div className="d-flex align-items-start gap-4">
              <Sidebar />
              <div className="flex-grow-1 min-w-0 qf-page-enter">
                {children}
              </div>
            </div>
          ) : (
            <div className="qf-page-enter">{children}</div>
          )}
        </div>
      </main>
      {showFooter && <Footer />}
    </div>
  );
}
