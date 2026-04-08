const jwt = require('jsonwebtoken');

const env = require('../config/env');
const ROLES = require('../constants/roles');
const User = require('../modules/users/users.model');

function buildError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function authMiddleware(req, _res, next) {
  try {
    const header = req.headers.authorization || '';

    if (!header.startsWith('Bearer ')) {
      return next(buildError('Authentication required.', 401));
    }

    const token = header.slice(7);
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('-passwordHash').lean();

    if (!user) {
      return next(buildError('Account not found.', 401));
    }

    if (user.status !== 'ACTIVE') {
      return next(buildError('This account is not active.', 403));
    }

    req.auth = payload;
    req.user = user;
    return next();
  } catch (_error) {
    return next(buildError('Invalid or expired session token.', 401));
  }
}

function requireRoles(...roles) {
  return (req, _res, next) => {
    const userRoles = req.user?.roles || [];

    if (userRoles.includes(ROLES.ADMIN)) {
      return next();
    }

    if (!roles.some((role) => userRoles.includes(role))) {
      return next(buildError('You do not have permission to access this resource.', 403));
    }

    return next();
  };
}

module.exports = authMiddleware;
module.exports.requireRoles = requireRoles;
