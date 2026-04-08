const asyncHandler = require('../../utils/async-handler');

const listUsers = asyncHandler(async (_req, res) => {
  res.status(501).json({ message: 'Users module scaffolded. Implement business logic in users.service.js.' });
});

module.exports = {
  listUsers,
};
