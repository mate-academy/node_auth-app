import { authClient } from '../http/authClient.js';
import { httpClient } from '../http/httpClient.js';

function register({ name, email, password }) {
  return httpClient.post('/registration', { name, email, password });
}

function login({ email, password }) {
  return httpClient.post('/login', { email, password });
}

function logout() {
  return httpClient.post('/logout');
}

function activate(activationToken) {
  return httpClient.get(`/activation/${activationToken}`);
}

function refresh() {
  return authClient.get('/refresh');
}

function forgotPassword({ email }) {
  return httpClient.post('/forgot-password', { email });
}

function resetPassword(resetToken, { password, confirmPassword }) {
  return httpClient.post(`/reset-password/${resetToken}`, {
    password,
    confirmPassword,
  });
}

export const authService = {
  register,
  login,
  logout,
  activate,
  refresh,
  forgotPassword,
  resetPassword,
};
