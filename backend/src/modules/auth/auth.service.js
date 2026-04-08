const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const env = require('../../config/env');
const ROLES = require('../../constants/roles');
const usersService = require('../users/users.service');

function createHttpError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeOptionalText(value) {
  const normalized = String(value || '').trim();
  return normalized || '';
}

function buildAuthResponse(user) {
  return {
    token: jwt.sign(
      {
        sub: String(user._id),
        username: user.username,
        roles: user.roles,
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn },
    ),
    tokenType: 'Bearer',
    userId: String(user._id),
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    profileImageUrl: user.profileImageUrl || '',
    roles: user.roles,
    department: user.department || '',
    designation: user.designation || '',
  };
}

const authService = {
  async login(payload) {
    const user = await usersService.findAuthUser(payload.usernameOrEmail);

    if (!user) {
      throw createHttpError('Invalid username/email or password.', 401);
    }

    if (user.status !== 'ACTIVE') {
      throw createHttpError('This account is not active.', 403);
    }

    const passwordMatches = await bcrypt.compare(
      String(payload.password || ''),
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw createHttpError('Invalid username/email or password.', 401);
    }

    return buildAuthResponse(user);
  },

  async registerDonor(payload) {
    if (await usersService.isUsernameTaken(payload.username)) {
      throw createHttpError('Username is already taken.', 409);
    }

    if (await usersService.isEmailTaken(payload.email)) {
      throw createHttpError('Email is already registered.', 409);
    }

    const passwordHash = await bcrypt.hash(String(payload.password || ''), 10);

    const user = await usersService.createUser({
      username: String(payload.username).trim(),
      email: String(payload.email).trim().toLowerCase(),
      passwordHash,
      fullName: String(payload.fullName).trim(),
      phoneNumber: normalizeOptionalText(payload.phoneNumber),
      bloodGroup: payload.bloodGroup || null,
      address: normalizeOptionalText(payload.address),
      city: normalizeOptionalText(payload.city),
      state: normalizeOptionalText(payload.state),
      pincode: normalizeOptionalText(payload.pincode),
      isBloodDonor: Boolean(payload.isBloodDonor),
      profileImageUrl: '',
      department: '',
      designation: '',
      roles: [ROLES.DONOR],
      status: 'ACTIVE',
    });

    return buildAuthResponse(user);
  },
};

module.exports = authService;
