import axios from 'axios';

const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const baseURL = rawBaseUrl.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = apiClient;

let csrfPromise = null;

export async function fetchCsrfToken() {
  const cached = localStorage.getItem('csrfToken');
  if (cached) return cached;

  if (!csrfPromise) {
    csrfPromise = apiClient
      .get('/auth/csrf-token')
      .then((res) => {
        const token =
          res.data?.data?.csrfToken ||
          res.data?.csrfToken ||
          res.headers?.['x-csrf-token'] ||
          '';
        if (token) {
          localStorage.setItem('csrfToken', token);
        }
        return token;
      })
      .catch(() => '')
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
}

apiClient.interceptors.request.use(async (config) => {
  config.headers = config.headers || {};

  const authToken =
    localStorage.getItem('authToken') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('token');

  if (authToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }

  const method = (config.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    let csrfToken = localStorage.getItem('csrfToken');
    if (!csrfToken && !config.url?.includes('/auth/csrf-token')) {
      csrfToken = await fetchCsrfToken();
    }
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const csrfToken =
      response.data?.data?.csrfToken ||
      response.data?.csrfToken ||
      response.headers?.['x-csrf-token'];
    if (csrfToken) {
      localStorage.setItem('csrfToken', csrfToken);
    }

    const accessToken =
      response.data?.data?.token ||
      response.data?.data?.accessToken ||
      response.data?.token;
    if (accessToken) {
      localStorage.setItem('authToken', accessToken);
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const msg = String(error.response?.data?.message || '').toLowerCase();
    const isCsrfError = error.response?.status === 403 && msg.includes('csrf');

    if (isCsrfError && originalRequest && !originalRequest._csrfRetried) {
      originalRequest._csrfRetried = true;
      localStorage.removeItem('csrfToken');
      const freshToken = await fetchCsrfToken();
      if (freshToken) {
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers['X-CSRF-Token'] = freshToken;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;