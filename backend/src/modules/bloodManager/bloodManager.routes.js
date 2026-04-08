const express = require('express');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const Request = require('../hospitalRequests/hospitalRequests.model');
const BloodAppointment = require('../bloodAppointments/bloodAppointments.model');
const BloodInventory = require('../inventory/bloodInventory.model');
const User = require('../users/users.model');
const { serializeRequest, serializeAppointment } = require('../../utils/serializers');
const { createNotification } = require('../../utils/portal-utils');
const {
  BLOOD_APPOINTMENT_STATUSES,
  BLOOD_FULFILLMENT_STATUSES,
  BLOOD_REQUEST_STATUSES,
  addBloodToInventory,
  allocateBloodInventory,
  ensureAppointmentCanBeCompleted,
  ensureAppointmentCanBeMatched,
  ensureAppointmentCanBeScheduled,
  ensureBloodRequestCanBeApproved,
  ensureBloodRequestCanBePublished,
  ensureBloodRequestCanUseInventory,
  syncBloodRequestState,
  validateAppointmentSchedulePayload,
  validateInventoryAllocationUnits,
  validateUnitsCollected,
} = require('../bloodAppointments/bloodWorkflow');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.BLOOD_MANAGER));

async function getInventoryForGroup(bloodGroup) {
  return BloodInventory.findOne({ bloodGroup }).lean();
}

async function notifyHospitalUsers(request, message) {
  const hospitalUsers = await User.find({
    hospitalId: request.hospitalId,
    roles: ROLES.HOSPITAL_USER,
    status: 'ACTIVE',
  }).lean();

  await Promise.all(
    hospitalUsers.map((user) =>
      createNotification({
        userId: user._id,
        type: 'blood-request',
        message,
      })),
  );
}

router.get('/overview/stats', asyncHandler(async (_req, res) => {
  const [pendingReview, urgentPendingReview, pendingAppointments, scheduledAppointments, inventoryRecords] = await Promise.all([
    Request.countDocuments({ requestType: 'BLOOD', status: BLOOD_REQUEST_STATUSES.PENDING }),
    Request.countDocuments({ requestType: 'BLOOD', status: BLOOD_REQUEST_STATUSES.PENDING, isUrgent: true }),
    BloodAppointment.countDocuments({ status: BLOOD_APPOINTMENT_STATUSES.APPLIED }),
    BloodAppointment.countDocuments({ status: BLOOD_APPOINTMENT_STATUSES.SCHEDULED }),
    BloodInventory.countDocuments({ availableUnits: { $gt: 0 } }),
  ]);

  res.json(createApiResponse({
    message: 'Blood manager stats retrieved',
    data: {
      pendingReview,
      urgentPendingReview,
      pendingAppointments,
      scheduledAppointments,
      inventoryRecords,
    },
  }));
}));

router.get('/requests/pending', asyncHandler(async (_req, res) => {
  const requests = await Request.find({
    requestType: 'BLOOD',
    status: BLOOD_REQUEST_STATUSES.PENDING,
  }).sort({ isUrgent: -1, requiredDate: 1, createdAt: -1 }).lean();

  res.json(createApiResponse({
    message: 'Pending blood requests retrieved',
    data: requests.map(serializeRequest),
  }));
}));

router.get('/requests/all', asyncHandler(async (_req, res) => {
  const requests = await Request.find({ requestType: 'BLOOD' }).sort({ isUrgent: -1, createdAt: -1 }).lean();
  res.json(createApiResponse({
    message: 'All blood requests retrieved',
    data: requests.map(serializeRequest),
  }));
}));

router.get('/requests/detail/:id', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id).lean();
  if (!request || request.requestType !== 'BLOOD') {
    const error = new Error('Blood request not found.');
    error.statusCode = 404;
    throw error;
  }

  const inventory = await getInventoryForGroup(request.bloodGroup);
  res.json(createApiResponse({
    message: 'Blood request detail retrieved',
    data: serializeRequest({
      ...request,
      availableInInventory: inventory?.availableUnits || 0,
    }),
  }));
}));

router.put('/requests/:id/approve', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureBloodRequestCanBeApproved(request);

  const inventory = await getInventoryForGroup(request.bloodGroup);
  request.status = BLOOD_REQUEST_STATUSES.APPROVED_BLOOD;
  request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.APPROVED_BLOOD;
  request.approvedAt = new Date();
  request.availableInInventory = inventory?.availableUnits || 0;
  request.modificationMessage = 'Approved by blood manager.';
  await request.save();

  await notifyHospitalUsers(
    request,
    `${request.bloodGroup} blood request was approved and is ready for donor publication.`,
  );

  res.json(createApiResponse({
    message: 'Blood request approved',
    data: serializeRequest(request.toObject()),
  }));
}));

router.put('/requests/:id/publish', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureBloodRequestCanBePublished(request);

  const inventory = await getInventoryForGroup(request.bloodGroup);
  request.status = BLOOD_REQUEST_STATUSES.OPEN;
  request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.VISIBLE_TO_DONORS;
  request.publishedAt = new Date();
  request.availableInInventory = inventory?.availableUnits || 0;
  request.modificationMessage = 'Published to compatible donors.';
  await request.save();

  await notifyHospitalUsers(
    request,
    `${request.bloodGroup} blood request is now visible to compatible donors.`,
  );

  res.json(createApiResponse({
    message: 'Blood request published',
    data: serializeRequest(request.toObject()),
  }));
}));

router.put('/requests/:id/reject', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureBloodRequestCanBeApproved(request);

  const remarks = String(req.body.remarks || '').trim();
  if (remarks.length < 5) {
    const error = new Error('Add a clear rejection reason before closing the request.');
    error.statusCode = 400;
    throw error;
  }

  request.status = BLOOD_REQUEST_STATUSES.REJECTED;
  request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.REJECTED;
  request.remarks = remarks;
  request.closedAt = new Date();
  request.modificationMessage = 'Rejected by blood manager.';
  await request.save();

  await notifyHospitalUsers(
    request,
    `${request.bloodGroup} blood request was rejected. Reason: ${remarks}`,
  );

  res.json(createApiResponse({
    message: 'Blood request rejected',
    data: serializeRequest(request.toObject()),
  }));
}));

router.post('/requests/:id/inventory', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureBloodRequestCanUseInventory(request);

  const units = validateInventoryAllocationUnits(req.body.units);
  if (units > request.remainingUnits) {
    const error = new Error(`Only ${request.remainingUnits} units are still required for this request.`);
    error.statusCode = 409;
    throw error;
  }

  const inventory = await allocateBloodInventory(BloodInventory, request.bloodGroup, units);
  request.fulfilledUnits = Number(request.fulfilledUnits || 0) + units;
  request.remainingUnits = Math.max(Number(request.quantity || 0) - Number(request.fulfilledUnits || 0), 0);
  request.availableInInventory = inventory.availableUnits;
  request.modificationMessage = `Allocated ${units} blood unit(s) from inventory.`;
  await request.save();

  const synced = await syncBloodRequestState(Request, BloodAppointment, request._id);

  await notifyHospitalUsers(
    request,
    `${units} ${request.bloodGroup} unit(s) were allocated from inventory to your request.`,
  );

  res.json(createApiResponse({
    message: 'Blood inventory allocated to request',
    data: serializeRequest({
      ...synced.toObject(),
      availableInInventory: inventory.availableUnits,
    }),
  }));
}));

router.get('/appointments/pending', asyncHandler(async (_req, res) => {
  const appointments = await BloodAppointment.find({
    status: BLOOD_APPOINTMENT_STATUSES.APPLIED,
  }).sort({ appointmentDate: 1, createdAt: 1 }).lean();

  res.json(createApiResponse({
    message: 'Applied donor responses retrieved',
    data: appointments.map(serializeAppointment),
  }));
}));

router.get('/appointments/matched', asyncHandler(async (_req, res) => {
  const appointments = await BloodAppointment.find({
    status: BLOOD_APPOINTMENT_STATUSES.MATCHED,
  }).sort({ appointmentDate: 1, updatedAt: -1 }).lean();

  res.json(createApiResponse({
    message: 'Matched donor responses retrieved',
    data: appointments.map(serializeAppointment),
  }));
}));

router.get('/appointments/confirmed', asyncHandler(async (_req, res) => {
  const appointments = await BloodAppointment.find({
    status: BLOOD_APPOINTMENT_STATUSES.SCHEDULED,
  }).sort({ appointmentDate: 1, updatedAt: -1 }).lean();

  res.json(createApiResponse({
    message: 'Scheduled appointments retrieved',
    data: appointments.map(serializeAppointment),
  }));
}));

router.get('/appointments/completed', asyncHandler(async (_req, res) => {
  const appointments = await BloodAppointment.find({
    status: BLOOD_APPOINTMENT_STATUSES.COMPLETED,
  }).sort({ completedAt: -1, updatedAt: -1 }).lean();

  res.json(createApiResponse({
    message: 'Completed appointments retrieved',
    data: appointments.map(serializeAppointment),
  }));
}));

router.get('/appointments/detail/:id', asyncHandler(async (req, res) => {
  const appointment = await BloodAppointment.findById(req.params.id).lean();
  if (!appointment) {
    const error = new Error('Blood appointment not found.');
    error.statusCode = 404;
    throw error;
  }

  res.json(createApiResponse({
    message: 'Blood appointment detail retrieved',
    data: serializeAppointment(appointment),
  }));
}));

router.put('/appointments/:id/match', asyncHandler(async (req, res) => {
  const appointment = await BloodAppointment.findById(req.params.id);
  const request = appointment?.hospitalRequestId
    ? await Request.findById(appointment.hospitalRequestId)
    : null;
  ensureAppointmentCanBeMatched(appointment, request);

  appointment.status = BLOOD_APPOINTMENT_STATUSES.MATCHED;
  appointment.matchedAt = new Date();
  appointment.remarks = String(req.body.remarks || appointment.remarks || '').trim();
  await appointment.save();

  const syncedRequest = await syncBloodRequestState(Request, BloodAppointment, request._id);

  await createNotification({
    userId: appointment.donorId,
    type: 'blood-match',
    message: `Your blood response for ${request.hospitalName} was matched by the blood manager.`,
  });

  res.json(createApiResponse({
    message: 'Donor response matched successfully',
    data: {
      appointment: serializeAppointment(appointment.toObject()),
      request: serializeRequest(syncedRequest.toObject()),
    },
  }));
}));

router.put('/appointments/:id/confirm', asyncHandler(async (req, res) => {
  const appointment = await BloodAppointment.findById(req.params.id);
  ensureAppointmentCanBeScheduled(appointment);

  const nextSchedule = validateAppointmentSchedulePayload({
    appointmentDate: req.body.appointmentDate || appointment.appointmentDate.toISOString().slice(0, 10),
    timeSlot: req.body.timeSlot || appointment.timeSlot,
    remarks: req.body.remarks || appointment.remarks,
  });

  appointment.status = BLOOD_APPOINTMENT_STATUSES.SCHEDULED;
  appointment.appointmentDate = nextSchedule.appointmentDate;
  appointment.timeSlot = nextSchedule.timeSlot;
  appointment.remarks = nextSchedule.remarks;
  appointment.scheduledAt = new Date();
  await appointment.save();

  const syncedRequest = await syncBloodRequestState(Request, BloodAppointment, appointment.hospitalRequestId);

  await createNotification({
    userId: appointment.donorId,
    type: 'blood-schedule',
    message: `Your blood donation appointment was scheduled for ${appointment.timeSlot.toLowerCase()} on ${appointment.appointmentDate.toISOString().slice(0, 10)}.`,
  });

  res.json(createApiResponse({
    message: 'Appointment scheduled successfully',
    data: {
      appointment: serializeAppointment(appointment.toObject()),
      request: serializeRequest(syncedRequest.toObject()),
    },
  }));
}));

router.put('/appointments/:id/reject', asyncHandler(async (req, res) => {
  const appointment = await BloodAppointment.findById(req.params.id);
  if (!appointment || [BLOOD_APPOINTMENT_STATUSES.COMPLETED, BLOOD_APPOINTMENT_STATUSES.CANCELLED].includes(appointment.status)) {
    const error = new Error('This donor response can no longer be rejected.');
    error.statusCode = 409;
    throw error;
  }

  const reason = String(req.body.reason || '').trim();
  if (reason.length < 5) {
    const error = new Error('Add a clear rejection reason before continuing.');
    error.statusCode = 400;
    throw error;
  }

  appointment.status = BLOOD_APPOINTMENT_STATUSES.REJECTED;
  appointment.rejectionReason = reason;
  appointment.remarks = reason;
  await appointment.save();

  const syncedRequest = appointment.hospitalRequestId
    ? await syncBloodRequestState(Request, BloodAppointment, appointment.hospitalRequestId)
    : null;

  await createNotification({
    userId: appointment.donorId,
    type: 'blood-rejected',
    message: `Your blood response could not move forward. Reason: ${reason}`,
  });

  res.json(createApiResponse({
    message: 'Appointment rejected',
    data: {
      appointment: serializeAppointment(appointment.toObject()),
      request: syncedRequest ? serializeRequest(syncedRequest.toObject()) : null,
    },
  }));
}));

router.put('/appointments/:id/complete', asyncHandler(async (req, res) => {
  const appointment = await BloodAppointment.findById(req.params.id);
  const request = appointment?.hospitalRequestId
    ? await Request.findById(appointment.hospitalRequestId)
    : null;
  ensureAppointmentCanBeCompleted(appointment, request);

  const unitsCollected = validateUnitsCollected(req.body.unitsCollected || req.body.bloodUnitsCollected);
  if (unitsCollected > Number(appointment.plannedUnits || 1)) {
    const error = new Error(`Only ${appointment.plannedUnits || 1} unit(s) can be completed for this donor appointment.`);
    error.statusCode = 409;
    throw error;
  }

  appointment.status = BLOOD_APPOINTMENT_STATUSES.COMPLETED;
  appointment.unitsCollected = unitsCollected;
  appointment.remarks = String(req.body.remarks || '').trim();
  appointment.completedAt = new Date();
  await appointment.save();

  let extraUnits = unitsCollected;
  if (request) {
    const unitsForRequest = Math.min(extraUnits, Number(request.remainingUnits || 0));
    request.fulfilledUnits = Number(request.fulfilledUnits || 0) + unitsForRequest;
    request.remainingUnits = Math.max(Number(request.quantity || 0) - Number(request.fulfilledUnits || 0), 0);
    request.modificationMessage = `Completed donor donation added ${unitsForRequest} unit(s).`;
    await request.save();
    extraUnits -= unitsForRequest;
  }

  if (extraUnits > 0) {
    await addBloodToInventory(
      BloodInventory,
      appointment.donorBloodGroup,
      extraUnits,
      'Surplus collected from donor appointment',
    );
  }

  const syncedRequest = request
    ? await syncBloodRequestState(Request, BloodAppointment, request._id)
    : null;
  const inventory = await getInventoryForGroup(appointment.donorBloodGroup);

  if (syncedRequest) {
    syncedRequest.availableInInventory = inventory?.availableUnits || 0;
    await syncedRequest.save();
    await notifyHospitalUsers(
      syncedRequest,
      `${unitsCollected} ${appointment.donorBloodGroup} unit(s) were completed for your blood request.`,
    );
  }

  await createNotification({
    userId: appointment.donorId,
    type: 'blood-completed',
    message: `Your blood donation for ${appointment.hospitalName} was marked as completed.`,
  });

  res.json(createApiResponse({
    message: 'Blood appointment completed',
    data: {
      appointment: serializeAppointment(appointment.toObject()),
      request: syncedRequest ? serializeRequest(syncedRequest.toObject()) : null,
      inventory: inventory
        ? {
            id: inventory._id.toString(),
            bloodGroup: inventory.bloodGroup,
            availableUnits: inventory.availableUnits,
          }
        : null,
    },
  }));
}));

router.get('/inventory', asyncHandler(async (_req, res) => {
  const inventory = await BloodInventory.find({}).sort({ bloodGroup: 1 }).lean();
  res.json(createApiResponse({
    message: 'Blood inventory retrieved',
    data: inventory.map((item) => ({
      id: item._id.toString(),
      bloodGroup: item.bloodGroup,
      availableUnits: item.availableUnits || 0,
      reservedUnits: item.reservedUnits || 0,
      lastUpdated: item.updatedAt,
      lastDonationAt: item.lastDonationAt,
      status: item.availableUnits > 0 ? 'ACTIVE' : 'EMPTY',
    })),
  }));
}));

module.exports = router;
