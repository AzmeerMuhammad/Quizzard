import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleRoute({ allowedRole }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    const fallback = user.role === 'teacher' ? '/teacher' : '/student';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}

