import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../shared/contexts/AuthContext';

export const RequireGuest = () => {
  const { authData, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return <h1>Loading...</h1>;
  }

  if (authData) {
    return <Navigate to='/profile' replace />;
  }

  return <Outlet />;
};
