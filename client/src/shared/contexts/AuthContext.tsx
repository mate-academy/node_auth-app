/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { UserAuthData } from '../../types/UserAuthData';
import { getUserData, refresh, setAuthCallbacks } from '../../api/api';

interface Props {
  children: React.ReactNode;
}

interface AuthContextType {
  authData: UserAuthData | null;
  setAuthData: React.Dispatch<React.SetStateAction<UserAuthData | null>>;
  isAuthLoading: boolean;
}

const AuthDataContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: Props) => {
  const [authData, setAuthData] = useState<UserAuthData | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    setAuthCallbacks(
      () => setAuthData(null),
      (accessToken: string) =>
        setAuthData((prev) => (prev ? { ...prev, accessToken } : null)),
    );
  }, []);

  const isRefreshCalled = useRef(false);

  useEffect(() => {
    const fetchRefresh = async () => {
      if (isRefreshCalled.current) {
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
        setIsAuthLoading(false);

        isRefreshCalled.current = false;
      }
    };

    fetchRefresh();
  }, []);

  return (
    <AuthDataContext.Provider value={{ authData, setAuthData, isAuthLoading }}>
      {children}
    </AuthDataContext.Provider>
  );
};

export const useAuth = () => {
  const authData = useContext(AuthDataContext);

  if (!authData) {
    throw Error('AuthDataContext must be used within AuthProvider');
  }

  return authData;
};

export const useRequiredAuth = () => {
  const { authData, ...rest } = useAuth();

  if (!authData) {
    throw new Error('useRequiredAuth must be used within RequireAuth');
  }

  return { authData, ...rest };
};
