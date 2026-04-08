const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function isStrongPassword(value) {
  const password = String(value || '');
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function validateLoginBody(body) {
  if (!String(body.usernameOrEmail || '').trim()) {
    return 'Username or email is required.';
  }

  if (!String(body.password || '').trim()) {
    return 'Password is required.';
  }

  return null;
}

function validateDonorRegistrationBody(body) {
  if (!/^[a-zA-Z0-9._]{3,50}$/.test(String(body.username || '').trim())) {
    return 'Username must be 3-50 characters and can only include letters, numbers, dots, and underscores.';
  }

  if (!isEmail(body.email)) {
    return 'A valid email address is required.';
  }

  if (!isStrongPassword(body.password)) {
    return 'Password must be at least 8 characters and include upper, lower, number, and special character.';
  }

  if (!/^[a-zA-Z\s]{2,100}$/.test(String(body.fullName || '').trim())) {
    return 'Full name must contain only letters and spaces.';
  }

  if (body.phoneNumber && !/^[0-9]{10}$/.test(String(body.phoneNumber).trim())) {
    return 'Phone number must be 10 digits.';
  }

  if (body.bloodGroup && !BLOOD_GROUPS.includes(String(body.bloodGroup).trim())) {
    return 'Blood group is invalid.';
  }

  if (body.pincode && !/^[0-9]{6}$/.test(String(body.pincode).trim())) {
    return 'Pincode must be 6 digits.';
  }

  return null;
}

module.exports = {
  validateLoginBody,
  validateDonorRegistrationBody,
};
