import React, { useContext } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { AuthContext } from './AuthContext';

export const PublicOnlyRoute = () => {
  const { user } = useContext(AuthContext);

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  return <Outlet />;
};
