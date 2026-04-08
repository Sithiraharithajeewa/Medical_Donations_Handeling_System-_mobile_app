const User = require('./users.model');

const baseProjection = '-passwordHash';

const usersRepository = {
  async findById(id) {
    return User.findById(id).select(baseProjection).lean();
  },

  async findByEmail(email) {
    return User.findOne({ email: String(email).trim().toLowerCase() });
  },

  async findByUsername(username) {
    return User.findOne({ username: String(username).trim() });
  },

  async findByLogin(usernameOrEmail) {
    const value = String(usernameOrEmail).trim();

    return User.findOne({
      $or: [
        { email: value.toLowerCase() },
        { username: value },
      ],
    });
  },

  async usernameExists(username) {
    return User.exists({ username: String(username).trim() });
  },

  async emailExists(email) {
    return User.exists({ email: String(email).trim().toLowerCase() });
  },

  async create(payload) {
    return User.create(payload);
  },

  async updateById(id, payload) {
    return User.findByIdAndUpdate(id, payload, { new: true });
  },

  async list(filter = {}) {
    return User.find(filter).select(baseProjection).sort({ createdAt: -1 }).lean();
  },
};

module.exports = usersRepository;
