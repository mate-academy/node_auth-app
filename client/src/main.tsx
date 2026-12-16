import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { RequireAuth } from './modules/RequireAuth/RequireAuth';
import { ProfilePage } from './modules/ProfilePage';
import { NotFoundPage } from './modules/NotFoundPage';
import { LoginPage } from './modules/LoginPage';
import { RegistrationPage } from './modules/RegistrationPage';
import './styles/global.scss';
import { CheckEmailPage } from './modules/CheckEmailPage';
import { AuthProvider } from './shared/contexts/AuthContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<Navigate to={'profile'} replace />} />

            <Route path="login" element={<LoginPage />} />
            <Route path="registration" element={<RegistrationPage />} />
            <Route path="check-email" element={<CheckEmailPage />} />

            <Route element={<RequireAuth />}>
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </HashRouter>
  </StrictMode>,
);
