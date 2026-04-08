import { getApiBaseUrlForScope } from '../../constants/config';
import { SERVICE_SCOPES } from '../../constants/serviceScopes';

let accessToken = null;
let unauthorizedHandler = null;

function buildUrl(baseUrl, path, params) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${baseUrl}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') {
        return;
      }
      url.searchParams.set(key, String(value));
    });
  }

  return url.toString();
}

function isApiEnvelope(payload) {
  return Boolean(
    payload &&
      typeof payload === 'object' &&
      'data' in payload &&
      ('message' in payload || 'success' in payload || 'timestamp' in payload),
  );
}

function extractPayload(payload) {
  return isApiEnvelope(payload) ? payload.data : payload;
}

function stripHtml(value) {
  return String(value)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

async function parseResponse(response) {
  const text = await response.text();
  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function getPayloadMessage(payload, response) {
  if (typeof payload === 'string') {
    const normalized = stripHtml(payload);

    if (/cannot (get|post|put|patch|delete)/i.test(normalized)) {
      return 'This action is not available right now. Please try again later or contact support if the problem continues.';
    }

    return normalized || `Request failed with status ${response.status}`;
  }

  if (payload && typeof payload === 'object') {
    return (
      payload.message ||
      payload.error ||
      payload.details ||
      payload.title ||
      (Array.isArray(payload.errors) ? payload.errors[0]?.message : '') ||
      `Request failed with status ${response.status}`
    );
  }

  return `Request failed with status ${response.status}`;
}

function createError(response, payload) {
  const message = getPayloadMessage(payload, response);

  const error = new Error(message);
  error.status = response.status;
  error.payload = payload;
  return error;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export async function request(path, options = {}) {
  const {
    method = 'GET',
    baseUrl,
    scope = SERVICE_SCOPES.DEFAULT,
    params,
    body,
    headers,
    skipAuth = false,
    timeoutMs = 30000,
  } = options;
  const resolvedBaseUrl = baseUrl || getApiBaseUrlForScope(scope);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(buildUrl(resolvedBaseUrl, path, params), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(skipAuth || !accessToken ? {} : { Authorization: `Bearer ${accessToken}` }),
        ...headers,
      },
      body:
        body == null
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });

    const payload = await parseResponse(response);

    if (!response.ok) {
      const error = createError(response, payload);
      if (response.status === 401 && typeof unauthorizedHandler === 'function') {
        unauthorizedHandler(error);
      }
      throw error;
    }

    return extractPayload(payload);
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutError = new Error('The request took too long. Please try again.');
      timeoutError.code = 'TIMEOUT';
      throw timeoutError;
    }

    if (!error.status && !error.code) {
      const networkError = new Error('We could not connect right now. Check your internet connection and try again.');
      networkError.code = 'NETWORK_ERROR';
      throw networkError;
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export function createHttpClient(scope = SERVICE_SCOPES.DEFAULT) {
  return {
    get: (path, options) => request(path, { ...options, scope, method: 'GET' }),
    post: (path, body, options) => request(path, { ...options, scope, method: 'POST', body }),
    put: (path, body, options) => request(path, { ...options, scope, method: 'PUT', body }),
    patch: (path, body, options) => request(path, { ...options, scope, method: 'PATCH', body }),
    delete: (path, options) => request(path, { ...options, scope, method: 'DELETE' }),
  };
}

export const httpClient = {
  get: (path, options) => request(path, { ...options, scope: SERVICE_SCOPES.DEFAULT, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, scope: SERVICE_SCOPES.DEFAULT, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, scope: SERVICE_SCOPES.DEFAULT, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, scope: SERVICE_SCOPES.DEFAULT, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, scope: SERVICE_SCOPES.DEFAULT, method: 'DELETE' }),
};
