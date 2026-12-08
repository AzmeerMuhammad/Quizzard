import {
  Award,
  BookOpen,
  Compass,
  LayoutDashboard,
  PlusCircle,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function Sidebar() {
  const { user } = useAuth();
  if (!user) return null;

  const links =
    user.role === "teacher"
      ? [
          {
            to: "/teacher",
            label: "Dashboard",
            icon: LayoutDashboard,
            end: true,
          },
          { to: "/teacher/quizzes", label: "My Quizzes", icon: BookOpen },
          {
            to: "/teacher/quizzes/new",
            label: "Create Quiz",
            icon: PlusCircle,
          },
        ]
      : [
          {
            to: "/student",
            label: "Dashboard",
            icon: LayoutDashboard,
            end: true,
          },
          { to: "/student/quizzes", label: "Browse Quizzes", icon: Compass },
          { to: "/student/results", label: "My Results", icon: Award },
        ];

  return (
    <aside
      className="d-none d-lg-block"
      style={{ width: "230px", flexShrink: 0 }}
    >
      <div className="qf-card p-3 sticky-top" style={{ top: "92px" }}>
        <div className="small text-uppercase fw-bold text-body-secondary mb-2 px-2">
          {user.role === "teacher" ? "Teacher Studio" : "Student Hub"}
        </div>
        <nav
          className="d-flex flex-column gap-2"
          aria-label="Sidebar Navigation"
        >
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `qf-btn justify-content-start text-decoration-none ${
                    isActive ? "qf-btn-sun" : "qf-btn-surface"
                  }`
                }
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
