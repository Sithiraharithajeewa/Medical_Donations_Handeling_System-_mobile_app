const validate = (validator) => (req, _res, next) => {
  if (typeof validator !== 'function') {
    next();
    return;
  }

  const message = validator(req.body || {}, req);

  if (message) {
    const error = new Error(message);
    error.statusCode = 400;
    next(error);
    return;
  }

  next();
};

module.exports = validate;
