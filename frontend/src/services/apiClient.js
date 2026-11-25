import { APP_CONFIG } from '../config/appConfig';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let currentOperator = null;
let onUnauthorized = () => {};

/**
 * Cliente HTTP desacoplado (Indirección / Pure Fabrication) preparado para consumir
 * los endpoints REST del backend FastAPI cuando USE_MOCK_DATA = false.
 */
async function request(endpoint, options = {}) {
  const url = `${APP_CONFIG.API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    credentials: 'include',
    ...options,
  };

  const response = await fetch(url, config);
  if (!response.ok) {
    let detail = `Error HTTP ${response.status}`;
    try {
      const errBody = await response.json();
      detail = errBody.detail || errBody.message || detail;
    } catch {
      // ignore json parse error
    }
    const error = new ApiError(detail, response.status);
    if (
      response.status === 401 &&
      !['/auth/login', '/auth/me', '/auth/logout'].includes(endpoint)
    ) {
      onUnauthorized();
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
  setOperator: (operator) => {
    currentOperator = operator;
  },
  getOperator: () => currentOperator,
  setOnUnauthorized: (callback) => {
    onUnauthorized = callback;
  },
};
