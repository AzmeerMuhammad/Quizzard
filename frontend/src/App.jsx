import CheckInbox from "./pages/public/CheckInbox";
import VerifyEmail from "./pages/public/VerifyEmail";
import Profile from "./pages/shared/Profile";
import Notifications from "./pages/shared/Notifications";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ToastContainer from "./components/ui/Toast";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import Landing from "./pages/public/Landing";
import Login from "./pages/public/Login";
import NotFound from "./pages/public/NotFound";
import Register from "./pages/public/Register";
import BrowseQuizzes from "./pages/student/BrowseQuizzes";
import MyResults from "./pages/student/MyResults";
import QuizInstructions from "./pages/student/QuizInstructions";
import ResultPage from "./pages/student/ResultPage";
import StudentDashboard from "./pages/student/StudentDashboard";
import TakeQuiz from "./pages/student/TakeQuiz";
import MyQuizzes from "./pages/teacher/MyQuizzes";
import QuizAnalytics from "./pages/teacher/QuizAnalytics";
import QuizBuilder from "./pages/teacher/QuizBuilder";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ToastContainer />
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/check-inbox" element={<CheckInbox />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            {/* Protected Student routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route element={<RoleRoute allowedRole="student" />}>
                <Route path="/student" element={<StudentDashboard />} />
                <Route path="/student/quizzes" element={<BrowseQuizzes />} />
                <Route
                  path="/student/quizzes/:quizId"
                  element={<QuizInstructions />}
                />
                <Route
                  path="/student/attempt/:attemptId"
                  element={<TakeQuiz />}
                />
                <Route
                  path="/student/results/:attemptId"
                  element={<ResultPage />}
                />
                <Route path="/student/results" element={<MyResults />} />
              </Route>

              {/* Protected Teacher routes */}
              <Route element={<RoleRoute allowedRole="teacher" />}>
                <Route path="/teacher" element={<TeacherDashboard />} />
                <Route path="/teacher/quizzes" element={<MyQuizzes />} />
                <Route path="/teacher/quizzes/new" element={<QuizBuilder />} />
                <Route
                  path="/teacher/quizzes/:quizId/edit"
                  element={<QuizBuilder />}
                />
                <Route
                  path="/teacher/quizzes/:quizId/analytics"
                  element={<QuizAnalytics />}
                />
              </Route>
            </Route>

            <Route path="/404" element={<NotFound />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
