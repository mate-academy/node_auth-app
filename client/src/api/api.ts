import type { newUser } from '../types/newUser';
import type { UserLoginData } from '../types/UserLoginData';

/* eslint-disable @typescript-eslint/no-explicit-any */
const BASE_URL = import.meta.env.VITE_API_URL;

type RequestMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const request = async (
  url: string,
  method: RequestMethod = 'GET',
  data: any = null,
) => {
  const options: RequestInit = { method };

  if (data) {
    options.credentials = 'include';
    options.body = JSON.stringify(data);
    options.headers = { 'Content-Type': 'application/json' };
  }

  const response = await fetch(BASE_URL + url, options);

  const payload = await response.json();

  if (!response.ok) {
    return { data: null, error: payload };
  }

  return { data: payload, error: null };
};

export const registerUser = (data: newUser) => {
  return request('/auth/registration', 'POST', data);
};

export const loginUser = (data: UserLoginData) => {
  return request('/auth/login', 'POST', data);
};
