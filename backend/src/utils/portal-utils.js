const Hospital = require('../modules/hospitals/hospitals.model');
const Notification = require('../modules/notifications/notifications.model');

async function createNotification({ userId, type = 'info', message }) {
  if (!userId || !message) {
    return null;
  }

  return Notification.create({ userId, type, message, isRead: false });
}

async function getHospitalForUser(user) {
  if (!user?.hospitalId) {
    return null;
  }

  return Hospital.findById(user.hospitalId).lean();
}

function parseQueryStatus(status) {
  return String(status || '').trim().toUpperCase();
}

function safeNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

module.exports = {
  createNotification,
  getHospitalForUser,
  parseQueryStatus,
  safeNumber,
};
