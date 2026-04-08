const ROLES = require('../../constants/roles');
const User = require('../users/users.model');
const Hospital = require('../hospitals/hospitals.model');
const Request = require('../hospitalRequests/hospitalRequests.model');
const BloodAppointment = require('../bloodAppointments/bloodAppointments.model');
const ItemDonation = require('../itemDonations/itemDonations.model');
const FundDonation = require('../fundDonations/fundDonations.model');
const Notification = require('../notifications/notifications.model');

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function isAdminUser(user) {
  return Boolean((user?.roles || []).includes(ROLES.ADMIN));
}

async function getUserById(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw createHttpError('Account not found.', 404);
  }

  return user;
}

async function getHospitalById(hospitalId) {
  const hospital = await Hospital.findById(hospitalId);

  if (!hospital) {
    throw createHttpError('Hospital not found.', 404);
  }

  return hospital;
}

async function getUserRelationCounts(user) {
  const [bloodAppointments, itemDonations, fundDonations, createdRequests, notifications] = await Promise.all([
    BloodAppointment.countDocuments({ donorId: user._id }),
    ItemDonation.countDocuments({ donorId: user._id }),
    FundDonation.countDocuments({ donorId: user._id }),
    Request.countDocuments({ createdByUserId: user._id }),
    Notification.countDocuments({ userId: user._id }),
  ]);

  return {
    bloodAppointments,
    itemDonations,
    fundDonations,
    createdRequests,
    notifications,
  };
}

function canPermanentlyDeleteUser(user, counts) {
  if (isAdminUser(user)) {
    return {
      allowed: false,
      reason: 'The site control account cannot be permanently deleted.',
    };
  }

  const totalLinkedRecords = (
    counts.bloodAppointments +
    counts.itemDonations +
    counts.fundDonations +
    counts.createdRequests
  );

  if (totalLinkedRecords > 0) {
    return {
      allowed: false,
      reason: 'This account has linked operational records. Deactivate it instead of deleting it.',
    };
  }

  return { allowed: true, reason: '' };
}

async function getHospitalRelationCounts(hospital) {
  const [linkedUsers, requests, bloodAppointments, itemDonations, fundDonations] = await Promise.all([
    User.countDocuments({ hospitalId: hospital._id }),
    Request.countDocuments({ hospitalId: hospital._id }),
    BloodAppointment.countDocuments({ hospitalId: hospital._id }),
    ItemDonation.countDocuments({ hospitalId: hospital._id }),
    FundDonation.countDocuments({ hospitalId: hospital._id }),
  ]);

  return {
    linkedUsers,
    requests,
    bloodAppointments,
    itemDonations,
    fundDonations,
  };
}

function canPermanentlyDeleteHospital(counts) {
  const totalLinkedRecords = (
    counts.linkedUsers +
    counts.requests +
    counts.bloodAppointments +
    counts.itemDonations +
    counts.fundDonations
  );

  if (totalLinkedRecords > 0) {
    return {
      allowed: false,
      reason: 'This hospital still has linked accounts or operational records. Deactivate it instead of deleting it.',
    };
  }

  return { allowed: true, reason: '' };
}

module.exports = {
  canPermanentlyDeleteHospital,
  canPermanentlyDeleteUser,
  createHttpError,
  getHospitalById,
  getHospitalRelationCounts,
  getUserById,
  getUserRelationCounts,
  isAdminUser,
};
