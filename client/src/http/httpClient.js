import { createClient } from './index.js';
import { authClient } from './authClient.js';

export const httpClient = createClient();

httpClient.interceptors.request.use(onRequest);
httpClient.interceptors.response.use(onResponseSuccess, onResponseError);

function onRequest(request) {
  const accessToken = localStorage.getItem('accessToken');

  if (accessToken) {
    request.headers.Authorization = `Bearer ${accessToken}`;
  }

  return request;
}

function onResponseSuccess(res) {
  return res.data;
}

async function onResponseError(error) {
  const originalRequest = error.config;

  if (
    error.response?.status !== 401 ||
    !originalRequest ||
    originalRequest._isRetry ||
    originalRequest.url?.includes('/refresh')
  ) {
    return Promise.reject(error);
  }

  originalRequest._isRetry = true;

  try {
    const { accessToken } = await authClient.get('/refresh');

    localStorage.setItem('accessToken', accessToken);

    originalRequest.headers = {
      ...originalRequest.headers,
      Authorization: `Bearer ${accessToken}`,
    };

    return httpClient.request(originalRequest);
  } catch {
    localStorage.removeItem('accessToken');

    return Promise.reject(error);
  }
}
