const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const env = require('./config/env');
const authRoutes = require('./modules/auth/auth.routes');
const usersRoutes = require('./modules/users/users.routes');
const donorRoutes = require('./modules/donor/donor.routes');
const hospitalRoutes = require('./modules/hospital/hospital.routes');
const itemManagerRoutes = require('./modules/itemManager/itemManager.routes');
const bloodManagerRoutes = require('./modules/bloodManager/bloodManager.routes');
const fundManagerRoutes = require('./modules/fundManager/fundManager.routes');
const adminRoutes = require('./modules/admin/admin.routes');
const uploadsRoutes = require('./modules/uploads/uploads.routes');
const errorMiddleware = require('./middlewares/error.middleware');

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientUrl === '*' || origin === env.clientUrl) {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
  })
);
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.resolve(process.cwd(), env.uploadsDir)));

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', backend: 'mongo' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/donor', donorRoutes);
app.use('/api/hospital', hospitalRoutes);
app.use('/api/manager', itemManagerRoutes);
app.use('/api/blood-manager', bloodManagerRoutes);
app.use('/api/fund-manager', fundManagerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadsRoutes);

app.use(errorMiddleware);

module.exports = app;
