const dns = require('node:dns');
const mongoose = require('mongoose');
const env = require('./env');

const connectDb = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is missing. Update backend/.env before starting the API.');
  }

  if (env.mongoDnsServers.length > 0) {
    dns.setServers(env.mongoDnsServers);
  }

  await mongoose.connect(env.mongoUri);
};

module.exports = connectDb;
