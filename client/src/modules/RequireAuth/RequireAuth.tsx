import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../shared/contexts/AuthContext';

export const RequireAuth = () => {
  const { authData, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return <h1>Loading...</h1>;
  }

  if (!authData) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
