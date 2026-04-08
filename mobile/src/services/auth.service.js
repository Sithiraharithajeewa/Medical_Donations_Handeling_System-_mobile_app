import { SERVICE_SCOPES } from '../constants/serviceScopes';
import { mapBackendRolesToPortalKeys } from '../constants/backendRoles';
import { ROLE_KEYS, roleKeys } from '../constants/roles';
import { createHttpClient } from './http/client';

const authClient = createHttpClient(SERVICE_SCOPES.AUTH);

async function loginAgainst(client, payload) {
  return client.post(
    '/auth/login',
    {
      usernameOrEmail: payload.usernameOrEmail,
      password: payload.password,
    },
    { skipAuth: true },
  );
}

export async function loginWithPassword({ usernameOrEmail, password }) {
  return loginAgainst(authClient, { usernameOrEmail, password });
}

export async function registerDonorAccount(payload) {
  return authClient.post('/auth/register/donor', payload, { skipAuth: true });
}

export function buildSessionFromAuthResponse(response, selectedPortal = ROLE_KEYS.DONOR) {
  const mappedRoles = mapBackendRolesToPortalKeys(response?.roles || []);
  const isAdminAccount = mappedRoles.includes(ROLE_KEYS.ADMIN);
  const availableRoles = isAdminAccount
    ? [ROLE_KEYS.ADMIN]
    : mappedRoles.filter((role) => role !== ROLE_KEYS.ADMIN);

  if (!availableRoles.length) {
    throw new Error('This account does not have a supported mobile role.');
  }

  if (!isAdminAccount && !availableRoles.includes(selectedPortal)) {
    throw new Error('Use the portal assigned to this account.');
  }

  const resolvedRole = isAdminAccount ? ROLE_KEYS.ADMIN : selectedPortal;

  return {
    token: response.token,
    userId: response.userId,
    username: response.username,
    email: response.email,
    displayName: response.fullName || response.username || 'Care Partner',
    role: resolvedRole,
    roles: availableRoles,
    profileImageUrl: response.profileImageUrl || '',
    department: response.department || '',
    designation: response.designation || '',
  };
}
