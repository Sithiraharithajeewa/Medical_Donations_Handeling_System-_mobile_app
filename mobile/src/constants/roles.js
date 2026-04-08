export const ROLE_KEYS = Object.freeze({
  DONOR: 'donor',
  HOSPITAL: 'hospital',
  ITEM_MANAGER: 'itemManager',
  BLOOD_MANAGER: 'bloodManager',
  FUND_MANAGER: 'fundManager',
  ADMIN: 'admin',
});

export const DEFAULT_ROLE = ROLE_KEYS.DONOR;

export const roleCatalog = Object.freeze({
  [ROLE_KEYS.DONOR]: {
    key: ROLE_KEYS.DONOR,
    label: 'Donor Portal',
    shortLabel: 'Donor',
    publicVisible: true,
    selfRegister: true,
    accessMode: 'self-service',
    mobileFit: 'mobile-first',
  },
  [ROLE_KEYS.HOSPITAL]: {
    key: ROLE_KEYS.HOSPITAL,
    label: 'Hospital Portal',
    shortLabel: 'Hospital',
    publicVisible: true,
    selfRegister: false,
    accessMode: 'admin-created',
    mobileFit: 'mobile-supported',
  },
  [ROLE_KEYS.ITEM_MANAGER]: {
    key: ROLE_KEYS.ITEM_MANAGER,
    label: 'Item Manager',
    shortLabel: 'Item Manager',
    publicVisible: true,
    selfRegister: false,
    accessMode: 'admin-created',
    mobileFit: 'mobile-supported',
  },
  [ROLE_KEYS.BLOOD_MANAGER]: {
    key: ROLE_KEYS.BLOOD_MANAGER,
    label: 'Blood Manager',
    shortLabel: 'Blood Manager',
    publicVisible: true,
    selfRegister: false,
    accessMode: 'admin-created',
    mobileFit: 'mobile-supported',
  },
  [ROLE_KEYS.FUND_MANAGER]: {
    key: ROLE_KEYS.FUND_MANAGER,
    label: 'Fund Manager',
    shortLabel: 'Fund Manager',
    publicVisible: true,
    selfRegister: false,
    accessMode: 'admin-created',
    mobileFit: 'mobile-supported',
  },
  [ROLE_KEYS.ADMIN]: {
    key: ROLE_KEYS.ADMIN,
    label: 'Admin Portal',
    shortLabel: 'Admin',
    publicVisible: false,
    selfRegister: false,
    accessMode: 'restricted',
    mobileFit: 'executive-only',
  },
});

export const roleKeys = Object.freeze(Object.keys(roleCatalog));
export const publicRoleKeys = Object.freeze(
  roleKeys.filter((roleKey) => roleCatalog[roleKey].publicVisible),
);
export const selfRegistrationRoleKeys = Object.freeze(
  roleKeys.filter((roleKey) => roleCatalog[roleKey].selfRegister),
);

export function isKnownRole(roleKey) {
  return roleKeys.includes(roleKey);
}

export function resolveRole(roleKey) {
  return isKnownRole(roleKey) ? roleKey : DEFAULT_ROLE;
}

export function getRoleMeta(roleKey) {
  return roleCatalog[resolveRole(roleKey)];
}
