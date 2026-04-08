const ROLES = require('../../constants/roles');

const WORKSPACE_ROLE_MAP = Object.freeze({
  hospital: ROLES.HOSPITAL_USER,
  itemManager: ROLES.ITEM_MANAGER,
  bloodManager: ROLES.BLOOD_MANAGER,
  fundManager: ROLES.FUND_MANAGER,
});

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeOptionalText(value) {
  return String(value || '').trim();
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function validateEmail(value, label, { required = false } = {}) {
  const normalized = normalizeEmail(value);

  if (!normalized) {
    if (required) {
      throw createHttpError(`${label} is required.`);
    }

    return '';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(normalized)) {
    throw createHttpError(`Enter a valid ${label.toLowerCase()}.`);
  }

  return normalized;
}

function validatePhone(value, label, { required = false } = {}) {
  const normalized = normalizeOptionalText(value);

  if (!normalized) {
    if (required) {
      throw createHttpError(`${label} is required.`);
    }

    return '';
  }

  const digits = normalized.replace(/[^\d+]/g, '');

  if (!/^\+?\d{9,15}$/.test(digits)) {
    throw createHttpError(`Enter a valid ${label.toLowerCase()}.`);
  }

  return normalized;
}

function validateText(value, label, { required = false, min = 0, max = 200 } = {}) {
  const normalized = normalizeOptionalText(value);

  if (!normalized) {
    if (required) {
      throw createHttpError(`${label} is required.`);
    }

    return '';
  }

  if (normalized.length < min) {
    throw createHttpError(`${label} must be at least ${min} characters.`);
  }

  if (normalized.length > max) {
    throw createHttpError(`${label} must be ${max} characters or fewer.`);
  }

  return normalized;
}

function validatePassword(value) {
  const password = String(value || '');

  if (!password.trim()) {
    throw createHttpError('Password is required.');
  }

  if (password.length < 8) {
    throw createHttpError('Password must be at least 8 characters.');
  }

  if (password.length > 72) {
    throw createHttpError('Password must be 72 characters or fewer.');
  }

  return password;
}

function mapWorkspaceRole(roleKey) {
  const mappedRole = WORKSPACE_ROLE_MAP[String(roleKey || '').trim()];

  if (!mappedRole) {
    throw createHttpError('Select a valid workspace role.');
  }

  return mappedRole;
}

function validateHospitalPayload(payload = {}) {
  return {
    name: validateText(payload.name, 'Hospital name', { required: true, min: 3, max: 120 }),
    email: validateEmail(payload.email, 'Hospital email'),
    phoneNumber: validatePhone(payload.phoneNumber, 'Hospital phone number'),
    address: validateText(payload.address, 'Address', { max: 240 }),
    city: validateText(payload.city, 'City', { max: 80 }),
    bankName: validateText(payload.bankName, 'Bank name', { max: 120 }),
    accountName: validateText(payload.accountName, 'Account name', { max: 120 }),
    accountNumber: validateText(payload.accountNumber, 'Account number', { max: 64 }),
    branchName: validateText(payload.branchName, 'Branch name', { max: 120 }),
    status: 'ACTIVE',
  };
}

function validateWorkspaceUserPayload(payload = {}) {
  const roleKey = String(payload.role || '').trim();
  const mappedRole = mapWorkspaceRole(roleKey);
  const hospitalId = String(payload.hospitalId || '').trim();

  if (roleKey === 'hospital' && !hospitalId) {
    throw createHttpError('Assign a hospital before creating a hospital workspace account.');
  }

  return {
    roleKey,
    mappedRole,
    hospitalId: hospitalId || null,
    username: validateText(payload.username, 'Username', { required: true, min: 3, max: 50 }),
    email: validateEmail(payload.email, 'Email', { required: true }),
    password: validatePassword(payload.password),
    fullName: validateText(payload.fullName, 'Full name', { required: true, min: 3, max: 100 }),
    phoneNumber: validatePhone(payload.phoneNumber, 'Phone number'),
    department: validateText(payload.department, 'Department', { max: 120 }),
    designation: validateText(payload.designation, 'Designation', { max: 120 }),
  };
}

module.exports = {
  WORKSPACE_ROLE_MAP,
  createHttpError,
  validateHospitalPayload,
  validateWorkspaceUserPayload,
};
