import { ROLE_KEYS } from '../../constants/roles';
import {
  hasMinLength,
  isValidEmail,
  isValidPhone,
} from '../../utils/validation';

export const workspaceRoleOptions = Object.freeze([
  { label: 'Hospital Portal', value: ROLE_KEYS.HOSPITAL },
  { label: 'Item Manager', value: ROLE_KEYS.ITEM_MANAGER },
  { label: 'Blood Manager', value: ROLE_KEYS.BLOOD_MANAGER },
  { label: 'Fund Manager', value: ROLE_KEYS.FUND_MANAGER },
]);

const backendRoleLabels = Object.freeze({
  ROLE_DONOR: 'Donor',
  ROLE_HOSPITAL_USER: 'Hospital Portal',
  ROLE_ITEM_MANAGER: 'Item Manager',
  ROLE_BLOOD_MANAGER: 'Blood Manager',
  ROLE_FUND_MANAGER: 'Fund Manager',
});

export function validateHospitalAdminForm(form) {
  if (!String(form.name || '').trim()) {
    return 'Hospital name is required.';
  }

  if (!hasMinLength(form.name, 3)) {
    return 'Hospital name must be at least 3 characters.';
  }

  if (form.email && !isValidEmail(form.email)) {
    return 'Enter a valid hospital email.';
  }

  if (form.phoneNumber && !isValidPhone(form.phoneNumber)) {
    return 'Enter a valid hospital phone number.';
  }

  return '';
}

export function validateWorkspaceAccountForm(form) {
  if (!form.role) {
    return 'Select a workspace role.';
  }

  if (form.role === ROLE_KEYS.HOSPITAL && !form.hospitalId) {
    return 'Select the hospital for this hospital portal account.';
  }

  if (!String(form.fullName || '').trim()) {
    return 'Full name is required.';
  }

  if (!String(form.username || '').trim()) {
    return 'Username is required.';
  }

  if (!hasMinLength(form.username, 3)) {
    return 'Username must be at least 3 characters.';
  }

  if (!isValidEmail(form.email)) {
    return 'Enter a valid email address.';
  }

  if (!String(form.password || '').trim()) {
    return 'Password is required.';
  }

  if (String(form.password).length < 8) {
    return 'Password must be at least 8 characters.';
  }

  if (form.phoneNumber && !isValidPhone(form.phoneNumber)) {
    return 'Enter a valid phone number.';
  }

  return '';
}

export function formatWorkspaceRoles(roles = []) {
  return roles
    .map((role) => backendRoleLabels[role])
    .filter(Boolean)
    .join(', ');
}

export function getAccountStatusActionLabel(status) {
  return status === 'ACTIVE' ? 'Deactivate' : 'Activate';
}

export function getHospitalStatusActionLabel(status) {
  return status === 'ACTIVE' ? 'Deactivate' : 'Activate';
}
