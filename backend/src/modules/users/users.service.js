const usersRepository = require('./users.repository');

const usersService = {
  async findAuthUser(usernameOrEmail) {
    return usersRepository.findByLogin(usernameOrEmail);
  },

  async isUsernameTaken(username) {
    return Boolean(await usersRepository.usernameExists(username));
  },

  async isEmailTaken(email) {
    return Boolean(await usersRepository.emailExists(email));
  },

  async createUser(payload) {
    return usersRepository.create(payload);
  },

  async findUserById(id) {
    return usersRepository.findById(id);
  },

  async updateUserById(id, payload) {
    return usersRepository.updateById(id, payload);
  },

  async listUsers(filter = {}) {
    return usersRepository.list(filter);
  },
};

module.exports = usersService;
