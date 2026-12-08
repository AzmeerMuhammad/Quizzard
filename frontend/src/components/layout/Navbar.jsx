import NotificationBell from "../notifications/NotificationBell";
import {
  Award,
  BookOpen,
  Compass,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Zap,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const studentLinks = [
    { to: "/student", label: "Home", icon: LayoutDashboard, end: true },
    { to: "/student/quizzes", label: "Quizzes", icon: Compass },
    { to: "/student/results", label: "Results", icon: Award },
  ];

  const teacherLinks = [
    { to: "/teacher", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/teacher/quizzes", label: "My Quizzes", icon: BookOpen },
    { to: "/teacher/quizzes/new", label: "Builder", icon: PlusCircle },
  ];

  const navLinks =
    user?.role === "teacher"
      ? teacherLinks
      : user?.role === "student"
        ? studentLinks
        : [];

  return (
    <>
      <header
        className="sticky-top border-bottom border-2 border-dark"
        style={{ backgroundColor: "var(--surface)", zIndex: 1030 }}
      >
        <div className="container py-2 py-md-3 d-flex align-items-center justify-content-between gap-2">
          <Link
            to={
              isAuthenticated
                ? user?.role === "teacher"
                  ? "/teacher"
                  : "/student"
                : "/"
            }
            className="d-flex align-items-center gap-2 text-decoration-none text-dark"
          >
            <span
              className="d-inline-flex align-items-center justify-content-center"
              style={{
                width: "38px",
                height: "38px",
                backgroundColor: "var(--sun)",
                border: "2px solid var(--ink)",
                borderRadius: "10px",
                boxShadow: "2px 2px 0 var(--ink)",
              }}
            >
              <Zap size={20} strokeWidth={2.5} color="var(--ink)" />
            </span>
            <span className="font-display fw-bold fs-4 tracking-tight">
              Quizzard
            </span>
          </Link>

          {isAuthenticated && (
            <nav
              className="d-none d-md-flex align-items-center gap-2"
              aria-label="Primary"
            >
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `qf-btn qf-btn-sm text-decoration-none ${
                        isActive ? "qf-btn-sun" : "qf-btn-surface"
                      }`
                    }
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          )}

          <div className="d-flex align-items-center gap-2">
            {isAuthenticated ? (
              <>
                <NotificationBell />
                <Link
                  to="/profile"
                  aria-label="Your profile"
                  className="profile-avatar"
                >
                  {user.avatar ? (
                    <img src={user.avatar} alt="Your avatar" />
                  ) : (
                    user.name?.slice(0, 1)
                  )}
                </Link>
                <div className="d-none d-xl-flex align-items-center gap-2">
                  <Badge tone={user?.role === "teacher" ? "lilac" : "sky"}>
                    {user?.role === "teacher" ? "Teacher" : "Student"}
                  </Badge>
                  <span
                    className="small fw-bold text-truncate"
                    style={{ maxWidth: "140px" }}
                  >
                    {user?.name}
                  </span>
                </div>
                <Button
                  variant="surface"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Log out"
                >
                  <LogOut size={16} />
                  <span className="d-none d-sm-inline">Log out</span>
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="qf-btn qf-btn-surface qf-btn-sm">
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="qf-btn qf-btn-primary qf-btn-sm"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar for authenticated users */}
      {isAuthenticated && navLinks.length > 0 && (
        <nav
          className="qf-mobile-bottom-nav d-md-none"
          aria-label="Mobile Navigation"
        >
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `qf-mobile-nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={18} strokeWidth={2.3} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}
    </>
  );
}
