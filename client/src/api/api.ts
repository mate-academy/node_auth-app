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
}

type Result<T> = { data: T; error: null } | { data: null; error: ApiError };

const request = async <T>(
  url: string,
  { method = 'GET', data, accessToken }: RequestOptions = {},
): Promise<Result<T>> => {
  const options: RequestInit = { method };

  options.credentials = 'include';

  options.headers = {};

  if (accessToken) {
    options.headers.Authorization = `Bearer ${accessToken}`;
  }

  if (data) {
    options.body = JSON.stringify(data);
    options.headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(BASE_URL + url, options);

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
