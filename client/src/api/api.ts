import type { ApiError } from '../types/ApiError';
import type { newUser } from '../types/newUser';
import type { UserAuthData } from '../types/UserAuthData';
import type { UserLoginData } from '../types/UserLoginData';

const BASE_URL = import.meta.env.VITE_API_URL;

type RequestMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: RequestMethod;
  data?: unknown;
  accessToken?: string;
  isRetry?: boolean;
}

type Result<T> = { data: T; error: null } | { data: null; error: ApiError };

interface AuthCallbacks {
  onAuthError: () => void;
  onTokenRefresh: (accessToken: string) => void;
}

let authCallbacks: AuthCallbacks | null = null;

export const setAuthCallbacks = (
  onAuthError: AuthCallbacks['onAuthError'],
  onTokenRefresh: AuthCallbacks['onTokenRefresh'],
) => {
  authCallbacks = {
    onAuthError,
    onTokenRefresh,
  };
};

const request = async <T>(
  url: string,
  requestOptions: RequestOptions = {},
): Promise<Result<T>> => {
  const { method = 'GET', data, accessToken, isRetry } = requestOptions;

  const options: RequestInit = { method };

  options.credentials = 'include';

  const headers: Record<string, string> = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  if (data) {
    options.body = JSON.stringify(data);
    headers['Content-Type'] = 'application/json';
  }

  options.headers = headers;

  const response = await fetch(BASE_URL + url, options);

  if (response.status === 401 && accessToken && !isRetry) {
    const refreshResponse = await refresh();

    if (refreshResponse.error) {
      authCallbacks?.onAuthError();

      return { data: null, error: refreshResponse.error };
    }

    const newAccessToken = refreshResponse.data.accessToken;

    authCallbacks?.onTokenRefresh(newAccessToken);

    return request<T>(url, {
      ...requestOptions,
      accessToken: newAccessToken,
      isRetry: true,
    });
  }

  if (response.status === 204) {
    return { data: null as T, error: null };
  }

  const payload = await response.json();

  if (!response.ok) {
    return { data: null, error: payload };
  }

  return { data: payload, error: null };
};

export const registerUser = (data: newUser) => {
  return request('/auth/registration', { method: 'POST', data });
};

export const loginUser = (data: UserLoginData) => {
  return request<UserAuthData>('/auth/login', { method: 'POST', data });
};

export const refresh = () => {
  return request<{ accessToken: string }>('/auth/refresh');
};

export const getUserData = (accessToken: string) => {
  return request<UserAuthData['user']>('/users/me', {
    method: 'GET',
    accessToken,
  });
};

export const activateUser = (activationToken: string) => {
  return request<UserAuthData>(`/auth/activation/${activationToken}`);
};

export const logout = () => {
  return request<null>('/auth/logout');
};

export const changeName = (newName: string, accessToken: string) => {
  return request<UserAuthData['user']>('/users/me/name', {
    method: 'PATCH',
    data: { newUserName: newName },
    accessToken,
  });
};

export const changeEmail = (
  password: string,
  pendingEmail: string,
  accessToken: string,
) => {
  return request<null>('/users/me/email', {
    method: 'PATCH',
    data: { password, pendingEmail },
    accessToken,
  });
};

export const confirmNewEmail = (activationToken: string) => {
  return request<null>(`/auth/new-email-confirmation/${activationToken}`);
};

export const changePassword = (
  oldPassword: string,
  newPassword: string,
  newPasswordConfirmation: string,
  accessToken: string,
) => {
  return request<UserAuthData['user']>('/users/me/password', {
    method: 'PATCH',
    data: { oldPassword, newPassword, newPasswordConfirmation },
    accessToken,
  });
};

export const requestPasswordChange = (email: string) => {
  return request<null>('/auth/password-reset', {
    method: 'POST',
    data: { email },
  });
};

export const resetPassword = (
  password: string,
  confirmation: string,
  confirmationToken: string,
) => {
  return request<null>(`/auth/password-reset/${confirmationToken}`, {
    method: 'PATCH',
    data: { password, confirmation },
  });
};
