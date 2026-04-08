import { SERVICE_SCOPES } from './serviceScopes';

export const BACKEND_MODE = 'mongo';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  process.env.EXPO_PUBLIC_MONGO_API_BASE_URL ||
  'http://192.168.1.12:5000/api';

export function getApiBaseUrlForScope(_scope = SERVICE_SCOPES.DEFAULT) {
  return API_BASE_URL;
}
