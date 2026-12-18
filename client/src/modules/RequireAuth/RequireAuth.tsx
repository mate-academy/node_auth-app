import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../../shared/contexts/AuthContext';
import { getUserData, refresh } from '../../api/api';

export const RequireAuth = () => {
  const { authData, setAuthData } = useAuth();
  const [isLoading, setIsLoading] = useState(!authData);

  const isRefreshCalled = useRef(false);

  useEffect(() => {
    const fetchRefresh = async () => {
      if (isRefreshCalled.current || authData) {
        return;
      }

      isRefreshCalled.current = true;

      try {
        const refreshResponse = await refresh();

        if (refreshResponse.error) {
          return;
        }

        const { accessToken } = refreshResponse.data;

        const userResponse = await getUserData(accessToken);

        if (userResponse.error) {
          return;
        }

        const userData = userResponse.data;

        setAuthData({ user: userData, accessToken });
      } catch (error) {
        console.log(error);
      } finally {
        setIsLoading(false);

        isRefreshCalled.current = false;
      }
    };

    fetchRefresh();
  }, [authData, setAuthData]);

  if (isLoading) {
    return <h1>Loading...</h1>;
  }

  if (!authData) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
