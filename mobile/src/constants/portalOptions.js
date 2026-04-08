import {
  publicRoleKeys,
  roleKeys,
  selfRegistrationRoleKeys,
  getRoleMeta,
} from './roles';

export const portalOptions = roleKeys.map((roleKey) => ({
  label: getRoleMeta(roleKey).label,
  value: roleKey,
}));

export const publicPortalOptions = publicRoleKeys.map((roleKey) => ({
  label: getRoleMeta(roleKey).label,
  value: roleKey,
}));

export const registerPortalOptions = selfRegistrationRoleKeys.map((roleKey) => ({
  label: getRoleMeta(roleKey).label,
  value: roleKey,
}));
