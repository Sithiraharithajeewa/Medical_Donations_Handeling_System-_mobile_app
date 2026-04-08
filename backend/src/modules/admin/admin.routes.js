const express = require('express');
const bcrypt = require('bcryptjs');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const usersService = require('../users/users.service');
const User = require('../users/users.model');
const Hospital = require('../hospitals/hospitals.model');
const Request = require('../hospitalRequests/hospitalRequests.model');
const Notification = require('../notifications/notifications.model');
const { serializeUser, serializeHospital, serializeRequest } = require('../../utils/serializers');
const {
  createHttpError,
  validateHospitalPayload,
  validateWorkspaceUserPayload,
} = require('./adminWorkflow');
const {
  canPermanentlyDeleteHospital,
  canPermanentlyDeleteUser,
  getHospitalById,
  getHospitalRelationCounts,
  getUserById,
  getUserRelationCounts,
  isAdminUser,
} = require('./adminRelations');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.ADMIN));

router.get('/stats', asyncHandler(async (_req, res) => {
  const users = await usersService.listUsers();
  const hospitals = await Hospital.find({}).lean();
  const requests = await Request.find({}).lean();

  const totalDonors = users.filter((item) => (item.roles || []).includes(ROLES.DONOR)).length;
  const totalHospitalUsers = users.filter((item) => (item.roles || []).includes(ROLES.HOSPITAL_USER)).length;
  const totalManagers = users.filter((item) => (item.roles || []).some((role) => [
    ROLES.ITEM_MANAGER,
    ROLES.BLOOD_MANAGER,
    ROLES.FUND_MANAGER,
  ].includes(role))).length;
  const deletedDonors = users.filter((item) => item.status === 'DISABLED').length;

  res.json(createApiResponse({
    message: 'Admin stats retrieved',
    data: {
      totalUsers: users.length,
      totalHospitals: hospitals.length,
      totalDonors,
      totalHospitalUsers,
      totalManagers,
      deletedDonors,
    },
  }));
}));

router.get('/users', asyncHandler(async (_req, res) => {
  const users = await usersService.listUsers();
  res.json(createApiResponse({ message: 'Users retrieved', data: users.map(serializeUser) }));
}));

router.get('/hospitals', asyncHandler(async (_req, res) => {
  const hospitals = await Hospital.find({}).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Hospitals retrieved', data: hospitals.map(serializeHospital) }));
}));

router.get('/requests', asyncHandler(async (_req, res) => {
  const requests = await Request.find({}).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Requests retrieved', data: requests.map(serializeRequest) }));
}));

router.get('/deleted-donors', asyncHandler(async (_req, res) => {
  const users = await usersService.listUsers({ status: 'DISABLED' });
  const donors = users.filter((item) => (item.roles || []).includes(ROLES.DONOR));
  res.json(createApiResponse({ message: 'Deleted donors retrieved', data: donors.map(serializeUser) }));
}));

router.post('/hospitals', asyncHandler(async (req, res) => {
  const payload = validateHospitalPayload(req.body || {});

  if (payload.email) {
    const existingHospital = await Hospital.findOne({ email: payload.email }).lean();

    if (existingHospital) {
      throw createHttpError('A hospital with this email already exists.', 409);
    }
  }

  const hospital = await Hospital.create(payload);

  res.status(201).json(createApiResponse({
    message: 'Hospital created successfully.',
    data: serializeHospital(hospital),
  }));
}));

router.post('/workspace-users', asyncHandler(async (req, res) => {
  const payload = validateWorkspaceUserPayload(req.body || {});

  if (await usersService.isUsernameTaken(payload.username)) {
    throw createHttpError('Username is already taken.', 409);
  }

  if (await usersService.isEmailTaken(payload.email)) {
    throw createHttpError('Email is already registered.', 409);
  }

  let linkedHospitalId = null;

  if (payload.hospitalId) {
    const hospital = await Hospital.findById(payload.hospitalId).lean();

    if (!hospital || hospital.status !== 'ACTIVE') {
      throw createHttpError('Select an active hospital for this workspace account.', 400);
    }

    linkedHospitalId = hospital._id;
  }

  const passwordHash = await bcrypt.hash(payload.password, 10);
  const user = await usersService.createUser({
    username: payload.username,
    email: payload.email,
    passwordHash,
    fullName: payload.fullName,
    phoneNumber: payload.phoneNumber,
    bloodGroup: null,
    address: '',
    city: '',
    state: '',
    pincode: '',
    isBloodDonor: false,
    profileImageUrl: '',
    department: payload.department,
    designation: payload.designation,
    hospitalId: linkedHospitalId,
    roles: [payload.mappedRole],
    status: 'ACTIVE',
  });

  res.status(201).json(createApiResponse({
    message: 'Workspace account created successfully.',
    data: serializeUser(user),
  }));
}));

router.patch('/users/:id/status', asyncHandler(async (req, res) => {
  const user = await getUserById(req.params.id);

  if (isAdminUser(user)) {
    throw createHttpError('The site control account cannot be activated or deactivated here.', 400);
  }

  const nextStatus = String(req.body?.status || '').trim().toUpperCase();

  if (!['ACTIVE', 'DISABLED'].includes(nextStatus)) {
    throw createHttpError('Select a valid account status.');
  }

  user.status = nextStatus;
  await user.save();

  res.json(createApiResponse({
    message: nextStatus === 'ACTIVE' ? 'Account activated.' : 'Account deactivated.',
    data: serializeUser(user),
  }));
}));

router.delete('/users/:id', asyncHandler(async (req, res) => {
  const user = await getUserById(req.params.id);
  const relationCounts = await getUserRelationCounts(user);
  const deleteDecision = canPermanentlyDeleteUser(user, relationCounts);

  if (!deleteDecision.allowed) {
    throw createHttpError(deleteDecision.reason, 409);
  }

  await Notification.deleteMany({ userId: user._id });
  await User.findByIdAndDelete(user._id);

  res.json(createApiResponse({
    message: 'Account permanently deleted.',
    data: { id: String(user._id) },
    meta: relationCounts,
  }));
}));

router.patch('/hospitals/:id/status', asyncHandler(async (req, res) => {
  const hospital = await getHospitalById(req.params.id);
  const nextStatus = String(req.body?.status || '').trim().toUpperCase();

  if (!['ACTIVE', 'INACTIVE'].includes(nextStatus)) {
    throw createHttpError('Select a valid hospital status.');
  }

  hospital.status = nextStatus;
  await hospital.save();

  if (nextStatus === 'INACTIVE') {
    await User.updateMany(
      {
        hospitalId: hospital._id,
        roles: ROLES.HOSPITAL_USER,
        status: { $ne: 'DISABLED' },
      },
      { $set: { status: 'LOCKED' } },
    );
  } else {
    await User.updateMany(
      {
        hospitalId: hospital._id,
        roles: ROLES.HOSPITAL_USER,
        status: 'LOCKED',
      },
      { $set: { status: 'ACTIVE' } },
    );
  }

  res.json(createApiResponse({
    message: nextStatus === 'ACTIVE' ? 'Hospital activated.' : 'Hospital deactivated.',
    data: serializeHospital(hospital),
  }));
}));

router.delete('/hospitals/:id', asyncHandler(async (req, res) => {
  const hospital = await getHospitalById(req.params.id);
  const relationCounts = await getHospitalRelationCounts(hospital);
  const deleteDecision = canPermanentlyDeleteHospital(relationCounts);

  if (!deleteDecision.allowed) {
    throw createHttpError(deleteDecision.reason, 409);
  }

  await Hospital.findByIdAndDelete(hospital._id);

  res.json(createApiResponse({
    message: 'Hospital permanently deleted.',
    data: { id: String(hospital._id) },
    meta: relationCounts,
  }));
}));

module.exports = router;
