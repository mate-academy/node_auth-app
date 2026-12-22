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
import { RequireGuest } from './modules/RequireGuest';
import { ActivationPage } from './modules/ActivationPage';
import { NewEmailConfirmation } from './modules/NewEmailConfirmation';
import { ForgotPasswordPage } from './modules/ForgotPasswordPage';
import { ResetPasswordPage } from './modules/ResetPasswordPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<Navigate to={'profile'} replace />} />

            <Route
              path="new-email-confirmation/:token"
              element={<NewEmailConfirmation />}
            />

            <Route element={<RequireGuest />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="registration" element={<RegistrationPage />} />
              <Route path="check-email" element={<CheckEmailPage />} />
              <Route path="activation/:token" element={<ActivationPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route
                path="password-reset/:token"
                element={<ResetPasswordPage />}
              />
            </Route>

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
