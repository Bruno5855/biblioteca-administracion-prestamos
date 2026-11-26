import { APP_CONFIG } from '../config/appConfig';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const ACCESS_TOKEN_KEY = 'tpdao_access_token';
let onUnauthorized = () => {};

/**
 * Cliente HTTP Bearer para los endpoints REST del backend FastAPI.
 */
async function request(endpoint, options = {}) {
  const url = `${APP_CONFIG.API_BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (token && endpoint !== '/auth/login') {
    headers.Authorization = `Bearer ${token}`;
  }
  const config = {
    ...options,
    headers,
    credentials: 'omit',
  };

  const response = await fetch(url, config);
  if (!response.ok) {
    let detail = `Error HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      detail = errBody.detail || errBody.message || detail;
      if (Array.isArray(detail)) {
        detail = detail
          .map((item) =>
            item && typeof item.msg === 'string'
              ? item.msg
              : String(item)
          )
          .join('; ');
      }
    } catch {
      // ignore json parse error
    }
    const error = new ApiError(detail, response.status);
    if (response.status === 401 && endpoint !== '/auth/login') {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY);
      onUnauthorized(error);
    }
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export const apiClient = {
  get: (endpoint) => request(endpoint, { method: 'GET' }),
  post: (endpoint, body) =>
    request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: (endpoint, body) =>
    request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (endpoint, body) =>
    request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
  getAccessToken: () => sessionStorage.getItem(ACCESS_TOKEN_KEY),
  setAccessToken: (token) => {
    if (token) sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    else sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  },
  clearAccessToken: () => sessionStorage.removeItem(ACCESS_TOKEN_KEY),
  setOnUnauthorized: (callback) => {
    onUnauthorized = callback;
  },
};
