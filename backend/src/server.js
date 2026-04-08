const http = require('http');

const app = require('./app');
const env = require('./config/env');
const connectDb = require('./config/db');
const seedPlatformData = require('./config/seed');

const startServer = async () => {
  try {
    await connectDb();
    await seedPlatformData();

    http.createServer(app).listen(env.port, () => {
      console.log(`Backend server running on port ${env.port}`);
    });
  } catch (error) {
    console.error('Backend startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
