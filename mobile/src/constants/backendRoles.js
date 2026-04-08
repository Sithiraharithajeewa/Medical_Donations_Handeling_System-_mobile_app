import { ROLE_KEYS } from './roles';

export const backendRoleMap = Object.freeze({
  ROLE_DONOR: ROLE_KEYS.DONOR,
  ROLE_HOSPITAL_USER: ROLE_KEYS.HOSPITAL,
  ROLE_ITEM_MANAGER: ROLE_KEYS.ITEM_MANAGER,
  ROLE_BLOOD_MANAGER: ROLE_KEYS.BLOOD_MANAGER,
  ROLE_FUND_MANAGER: ROLE_KEYS.FUND_MANAGER,
  ROLE_ADMIN: ROLE_KEYS.ADMIN,
});

export function mapBackendRolesToPortalKeys(roles = []) {
  return roles
    .map((role) => backendRoleMap[role])
    .filter(Boolean);
}
