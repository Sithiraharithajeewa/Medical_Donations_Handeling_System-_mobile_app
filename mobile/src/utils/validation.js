const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const internationalPhonePattern = /^\+?\d{9,15}$/;
const localPhonePattern = /^0\d{9}$/;

export function toTrimmedString(value) {
  return String(value || '').trim();
}

export function hasMinLength(value, minimum) {
  return toTrimmedString(value).length >= minimum;
}

export function isValidEmail(value) {
  return emailPattern.test(toTrimmedString(value));
}

export function isValidPhone(value) {
  if (!toTrimmedString(value)) {
    return true;
  }

  return internationalPhonePattern.test(String(value).replace(/[^\d+]/g, ''));
}

export function isValidLocalPhone(value) {
  return localPhonePattern.test(toTrimmedString(value).replace(/\s+/g, ''));
}

export function isValidPostalCode(
  value,
  { required = false, minDigits = 4, maxDigits = 10 } = {},
) {
  const input = toTrimmedString(value);

  if (!input) {
    return !required;
  }

  return new RegExp(`^\\d{${minDigits},${maxDigits}}$`).test(input);
}

export function validateSignInForm({ usernameOrEmail, password }) {
  if (!toTrimmedString(usernameOrEmail) || !toTrimmedString(password)) {
    return {
      form: 'Enter your username or email and your password to continue.',
      usernameOrEmail: !toTrimmedString(usernameOrEmail)
        ? 'Enter your username or email.'
        : '',
      password: !toTrimmedString(password) ? 'Enter your password.' : '',
    };
  }

  return {
    form: '',
    usernameOrEmail: '',
    password: '',
  };
}

export function validateDonorRegistrationForm(form) {
  const nextForm = form || {};

  if (
    !toTrimmedString(nextForm.fullName) ||
    !toTrimmedString(nextForm.username) ||
    !toTrimmedString(nextForm.email) ||
    !toTrimmedString(nextForm.password)
  ) {
    return 'Full name, username, email, and password are required.';
  }

  if (!hasMinLength(nextForm.fullName, 3)) {
    return 'Enter your full name so hospitals and coordinators can identify you correctly.';
  }

  if (!hasMinLength(nextForm.username, 3)) {
    return 'Choose a username with at least 3 characters.';
  }

  if (!isValidEmail(nextForm.email)) {
    return 'Enter a valid email address.';
  }

  if (String(nextForm.password || '').length < 8) {
    return 'Use a password with at least 8 characters.';
  }

  if (toTrimmedString(nextForm.phoneNumber) && !isValidPhone(nextForm.phoneNumber)) {
    return 'Enter a valid phone number.';
  }

  if (!isValidPostalCode(nextForm.pincode)) {
    return 'Enter a valid postal code.';
  }

  return '';
}

export function validateRecoveryEmail(email) {
  return isValidEmail(email) ? '' : 'Enter the email address linked to your account.';
}
