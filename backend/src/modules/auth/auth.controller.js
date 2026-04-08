const asyncHandler = require('../../utils/async-handler');
const createApiResponse = require('../../utils/api-response');
const authService = require('./auth.service');

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);

  res.status(200).json(
    createApiResponse({
      message: 'Login successful',
      data,
    }),
  );
});

const registerDonor = asyncHandler(async (req, res) => {
  const data = await authService.registerDonor(req.body);

  res.status(201).json(
    createApiResponse({
      message: 'Donor registered successfully',
      data,
    }),
  );
});

module.exports = {
  login,
  registerDonor,
};
