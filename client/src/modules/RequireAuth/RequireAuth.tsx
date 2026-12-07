import { Navigate, Outlet } from 'react-router';

export const RequireAuth = () => {
  const isAuthorized = true;

  if (!isAuthorized) {
    return <Navigate to={'/login'} replace />;
  }

  return <Outlet />;
};
