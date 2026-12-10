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
    { to: "/teacher/quizzes", label: "My Quizzes", icon: BookOpen, end: true },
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
      <header className="sticky-top qf-header">
        <div className="container qf-header-inner d-flex align-items-center justify-content-between gap-2">
          <Link
            to={
              isAuthenticated
                ? user?.role === "teacher"
                  ? "/teacher"
                  : "/student"
                : "/"
            }
            className="qf-brand"
          >
            <span className="qf-brand-mark">
              <Zap size={19} strokeWidth={2} />
            </span>
            <span className="qf-brand-name">Quizzard</span>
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
                      `qf-btn qf-btn-sm qf-nav-link ${isActive ? "active" : ""}`
                    }
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          )}

          <div className="qf-header-actions d-flex align-items-center gap-2">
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
