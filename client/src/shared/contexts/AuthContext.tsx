/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState } from 'react';
import type { UserAuthData } from '../../types/UserAuthData';

interface Props {
  children: React.ReactNode;
}

interface AuthContextType {
  authData: UserAuthData | null;
  setAuthData: (data: UserAuthData | null) => void;
}

const AuthDataContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: Props) => {
  const [authData, setAuthData] = useState<UserAuthData | null>(null);

  return (
    <AuthDataContext.Provider value={{ authData, setAuthData }}>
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
