const {
  createHttpError,
  safeNumber,
  sanitizeText,
  validatePhoneNumber,
  validateFutureOrTodayDate,
  isClosedRequestStatus,
  isExpiredRequest,
} = require('../hospitalRequests/requestWorkflow');

const BLOOD_GROUPS = Object.freeze(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const BLOOD_TIME_SLOTS = Object.freeze(['MORNING', 'AFTERNOON', 'EVENING']);

const BLOOD_REQUEST_STATUSES = Object.freeze({
  PENDING: 'PENDING',
  APPROVED_BLOOD: 'APPROVED_BLOOD',
  OPEN: 'OPEN',
  PARTIAL: 'PARTIAL',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
});

const BLOOD_FULFILLMENT_STATUSES = Object.freeze({
  AWAITING_REVIEW: 'AWAITING_REVIEW',
  APPROVED_BLOOD: 'APPROVED_BLOOD',
  VISIBLE_TO_DONORS: 'VISIBLE_TO_DONORS',
  APPLIED: 'APPLIED',
  MATCHED: 'MATCHED',
  SCHEDULED: 'SCHEDULED',
  PARTIAL: 'PARTIAL',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
});

const BLOOD_APPOINTMENT_STATUSES = Object.freeze({
  APPLIED: 'APPLIED',
  MATCHED: 'MATCHED',
  SCHEDULED: 'SCHEDULED',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
});

const BLOOD_COMPATIBILITY = Object.freeze({
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
});

const ACTIVE_APPOINTMENT_STATUSES = new Set([
  BLOOD_APPOINTMENT_STATUSES.APPLIED,
  BLOOD_APPOINTMENT_STATUSES.MATCHED,
  BLOOD_APPOINTMENT_STATUSES.SCHEDULED,
]);

const BLOOD_REQUEST_OPEN_STATUSES = new Set([
  BLOOD_REQUEST_STATUSES.APPROVED_BLOOD,
  BLOOD_REQUEST_STATUSES.OPEN,
  BLOOD_REQUEST_STATUSES.PARTIAL,
]);

function validateBloodGroup(value, fieldLabel = 'Blood group') {
  const bloodGroup = sanitizeText(value).toUpperCase();
  if (!BLOOD_GROUPS.includes(bloodGroup)) {
    throw createHttpError(`${fieldLabel} is invalid.`);
  }
  return bloodGroup;
}

function ensureBloodRequest(request) {
  if (!request) {
    throw createHttpError('Blood request not found.', 404);
  }

  if (String(request.requestType || '').toUpperCase() !== 'BLOOD') {
    throw createHttpError('This action only applies to blood requests.', 409);
  }

  if (isClosedRequestStatus(request.status) || isExpiredRequest(request)) {
    throw createHttpError('This blood request is no longer active.', 409);
  }
}

function isBloodGroupCompatible(donorBloodGroup, requestedBloodGroup) {
  const donorGroup = sanitizeText(donorBloodGroup).toUpperCase();
  const requestedGroup = sanitizeText(requestedBloodGroup).toUpperCase();
  if (!BLOOD_GROUPS.includes(donorGroup) || !BLOOD_GROUPS.includes(requestedGroup)) {
    return false;
  }

  return Boolean(BLOOD_COMPATIBILITY[donorGroup]?.includes(requestedGroup));
}

function getOpenMatchUnits(request) {
  const quantity = safeNumber(request.quantity || request.bloodUnits, 0);
  const fulfilledUnits = safeNumber(request.fulfilledUnits, 0);
  const matchedUnits = safeNumber(request.matchedUnits, 0);
  return Math.max(quantity - fulfilledUnits - matchedUnits, 0);
}

function ensureBloodRequestCanBeApproved(request) {
  ensureBloodRequest(request);
  if (String(request.status || '').toUpperCase() !== BLOOD_REQUEST_STATUSES.PENDING) {
    throw createHttpError('Only pending blood requests can be approved.', 409);
  }
}

function ensureBloodRequestCanBePublished(request) {
  ensureBloodRequest(request);
  if (String(request.status || '').toUpperCase() !== BLOOD_REQUEST_STATUSES.APPROVED_BLOOD) {
    throw createHttpError('Only approved blood requests can be published to donors.', 409);
  }
}

function ensureBloodRequestCanUseInventory(request) {
  ensureBloodRequest(request);
  if (!BLOOD_REQUEST_OPEN_STATUSES.has(String(request.status || '').toUpperCase())) {
    throw createHttpError('Inventory can only be applied to approved or open blood requests.', 409);
  }
  if (getOpenMatchUnits(request) <= 0 && safeNumber(request.remainingUnits, request.quantity) <= 0) {
    throw createHttpError('This blood request is already fully covered.', 409);
  }
}

function ensureDonorCanRespondToBloodRequest(request, donor) {
  if (!donor || !donor.isBloodDonor) {
    throw createHttpError('Only donors marked as blood donors can respond to blood requests.', 409);
  }

  const donorBloodGroup = validateBloodGroup(donor.bloodGroup, 'Donor blood group');

  if (!request) {
    return donorBloodGroup;
  }

  ensureBloodRequest(request);

  if (!BLOOD_REQUEST_OPEN_STATUSES.has(String(request.status || '').toUpperCase())) {
    throw createHttpError('This blood request is not open for donor response.', 409);
  }
  if (!request.publishedAt) {
    throw createHttpError('This blood request has not been published to donors yet.', 409);
  }
  const requestedBloodGroup = validateBloodGroup(request.bloodGroup, 'Requested blood group');

  if (!isBloodGroupCompatible(donorBloodGroup, requestedBloodGroup)) {
    throw createHttpError(`Your blood group ${donorBloodGroup} is not compatible with ${requestedBloodGroup}.`, 409);
  }

  if (getOpenMatchUnits(request) <= 0) {
    throw createHttpError('This blood request already has enough donor matches in progress.', 409);
  }

  return donorBloodGroup;
}

function validateBloodRequestPayload(payload) {
  const quantity = safeNumber(payload.quantity || payload.bloodUnits, 0);
  if (!Number.isFinite(quantity) || quantity < 1) {
    throw createHttpError('Blood units must be at least 1.');
  }

  if (quantity > 50) {
    throw createHttpError('Blood units are unrealistically high for a mobile request.');
  }

  const bloodGroup = validateBloodGroup(payload.bloodGroup, 'Blood group needed');
  const requiredDate = validateFutureOrTodayDate(payload.requiredDate, 'Needed-by date');
  const description = sanitizeText(payload.description);

  if (description && description.length > 500) {
    throw createHttpError('Patient or use-case note must stay under 500 characters.');
  }

  return {
    quantity,
    bloodUnits: quantity,
    bloodGroup,
    requiredDate,
    description,
  };
}

function calculateAgeFromDob(dobValue) {
  const dob = new Date(`${sanitizeText(dobValue)}T00:00:00`);
  if (Number.isNaN(dob.getTime())) {
    return NaN;
  }

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDelta = today.getMonth() - dob.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age;
}

function validateBloodAppointmentPayload(payload, donor, request) {
  const donorBloodGroup = ensureDonorCanRespondToBloodRequest(request, donor);

  const contactNumber = validatePhoneNumber(payload.contactNumber || donor.phoneNumber, 'Contact number');
  const fullName = sanitizeText(payload.fullName || donor.fullName);
  if (!fullName || fullName.length < 3) {
    throw createHttpError('Full name is required.');
  }

  const nic = sanitizeText(payload.nic);
  if (!nic) {
    throw createHttpError('NIC is required for blood donation booking.');
  }

  if (!/^(\d{9}[VvXx]|\d{12})$/.test(nic)) {
    throw createHttpError('NIC is invalid.');
  }

  const appointmentDate = validateFutureOrTodayDate(payload.appointmentDate, 'Preferred appointment date');
  const timeSlot = sanitizeText(payload.timeSlot).toUpperCase();
  if (!BLOOD_TIME_SLOTS.includes(timeSlot)) {
    throw createHttpError('Preferred time slot is invalid.');
  }

  const dob = sanitizeText(payload.dob);
  if (!dob) {
    throw createHttpError('Date of birth is required.');
  }

  const age = calculateAgeFromDob(dob);
  if (!Number.isFinite(age)) {
    throw createHttpError('Date of birth is invalid.');
  }
  if (age < 17 || age > 65) {
    throw createHttpError('Blood donation is limited to ages 17 to 65.');
  }

  const weightKg = safeNumber(payload.weightKg, 0);
  if (!Number.isFinite(weightKg) || weightKg < 50 || weightKg > 250) {
    throw createHttpError('Weight must be between 50 kg and 250 kg.');
  }

  if (!payload.gender) {
    throw createHttpError('Gender is required.');
  }

  if (!Boolean(payload.eligibilityConfirmed)) {
    throw createHttpError('Eligibility confirmation is required.');
  }

  return {
    contactNumber,
    fullName,
    nic,
    appointmentDate,
    timeSlot,
    dob,
    gender: sanitizeText(payload.gender),
    weightKg,
    recentActivities: Array.isArray(payload.recentActivities) ? payload.recentActivities : [],
    currentHealth: Array.isArray(payload.currentHealth) ? payload.currentHealth : [],
    infectiousHistory: Array.isArray(payload.infectiousHistory) ? payload.infectiousHistory : [],
    eligibilityConfirmed: true,
    donorBloodGroup,
  };
}

async function ensureNoDuplicateActiveApplication(BloodAppointment, donorId, requestId) {
  const existing = await BloodAppointment.findOne({
    donorId,
    hospitalRequestId: requestId,
    status: { $in: Array.from(ACTIVE_APPOINTMENT_STATUSES) },
  }).lean();

  if (existing) {
    throw createHttpError('You already have an active blood response for this request.', 409);
  }
}

async function syncBloodRequestState(Request, BloodAppointment, requestId) {
  const request = await Request.findById(requestId);
  if (!request) {
    return null;
  }

  const appointments = await BloodAppointment.find({
    hospitalRequestId: request._id,
    status: { $in: Array.from(ACTIVE_APPOINTMENT_STATUSES) },
  }).lean();

  const appliedUnits = appointments
    .filter((item) => item.status === BLOOD_APPOINTMENT_STATUSES.APPLIED)
    .reduce((sum, item) => sum + safeNumber(item.plannedUnits, 1), 0);
  const matchedUnits = appointments
    .filter((item) => [BLOOD_APPOINTMENT_STATUSES.MATCHED, BLOOD_APPOINTMENT_STATUSES.SCHEDULED].includes(item.status))
    .reduce((sum, item) => sum + safeNumber(item.plannedUnits, 1), 0);
  const scheduledUnits = appointments
    .filter((item) => item.status === BLOOD_APPOINTMENT_STATUSES.SCHEDULED)
    .reduce((sum, item) => sum + safeNumber(item.plannedUnits, 1), 0);

  request.matchedUnits = matchedUnits;
  request.remainingUnits = Math.max(safeNumber(request.quantity, 0) - safeNumber(request.fulfilledUnits, 0), 0);

  if (request.remainingUnits <= 0) {
    request.status = BLOOD_REQUEST_STATUSES.COMPLETED;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.COMPLETED;
    request.completedAt = request.completedAt || new Date();
    request.closedAt = request.closedAt || new Date();
  } else if (safeNumber(request.fulfilledUnits, 0) > 0) {
    request.status = BLOOD_REQUEST_STATUSES.PARTIAL;
    request.fulfillmentStatus =
      scheduledUnits > 0
        ? BLOOD_FULFILLMENT_STATUSES.SCHEDULED
        : matchedUnits > 0
          ? BLOOD_FULFILLMENT_STATUSES.MATCHED
          : appliedUnits > 0
            ? BLOOD_FULFILLMENT_STATUSES.APPLIED
            : BLOOD_FULFILLMENT_STATUSES.PARTIAL;
  } else if (scheduledUnits > 0) {
    request.status = BLOOD_REQUEST_STATUSES.OPEN;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.SCHEDULED;
  } else if (matchedUnits > 0) {
    request.status = BLOOD_REQUEST_STATUSES.OPEN;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.MATCHED;
  } else if (appliedUnits > 0) {
    request.status = BLOOD_REQUEST_STATUSES.OPEN;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.APPLIED;
  } else if (request.publishedAt) {
    request.status = BLOOD_REQUEST_STATUSES.OPEN;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.VISIBLE_TO_DONORS;
  } else if (request.approvedAt) {
    request.status = BLOOD_REQUEST_STATUSES.APPROVED_BLOOD;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.APPROVED_BLOOD;
  } else {
    request.status = BLOOD_REQUEST_STATUSES.PENDING;
    request.fulfillmentStatus = BLOOD_FULFILLMENT_STATUSES.AWAITING_REVIEW;
  }

  await request.save();
  return request;
}

function ensureAppointmentCanBeMatched(appointment, request) {
  if (!appointment) {
    throw createHttpError('Blood response not found.', 404);
  }

  if (appointment.status !== BLOOD_APPOINTMENT_STATUSES.APPLIED) {
    throw createHttpError('Only newly applied donor responses can be matched.', 409);
  }

  if (!request) {
    return;
  }

  ensureBloodRequest(request);

  if (!isBloodGroupCompatible(appointment.donorBloodGroup, request.bloodGroup)) {
    throw createHttpError('The donor blood group is not compatible with this request.', 409);
  }

  if (getOpenMatchUnits(request) <= 0) {
    throw createHttpError('This request already has enough matched donor units.', 409);
  }
}

function ensureAppointmentCanBeScheduled(appointment) {
  if (!appointment) {
    throw createHttpError('Blood response not found.', 404);
  }

  if (appointment.status !== BLOOD_APPOINTMENT_STATUSES.MATCHED) {
    throw createHttpError('Only matched donor responses can be scheduled.', 409);
  }
}

function ensureAppointmentCanBeCompleted(appointment, request) {
  if (!appointment) {
    throw createHttpError('Blood response not found.', 404);
  }

  if (appointment.status !== BLOOD_APPOINTMENT_STATUSES.SCHEDULED) {
    throw createHttpError('Only scheduled blood appointments can be completed.', 409);
  }

  if (request) {
    ensureBloodRequest(request);
  }
}

function validateAppointmentSchedulePayload(payload) {
  const appointmentDate = validateFutureOrTodayDate(payload.appointmentDate, 'Appointment date');
  const timeSlot = sanitizeText(payload.timeSlot).toUpperCase();
  if (!BLOOD_TIME_SLOTS.includes(timeSlot)) {
    throw createHttpError('Appointment time slot is invalid.');
  }

  return {
    appointmentDate,
    timeSlot,
    remarks: sanitizeText(payload.remarks),
  };
}

function validateUnitsCollected(value) {
  const unitsCollected = safeNumber(value, 0);
  if (!Number.isFinite(unitsCollected) || unitsCollected <= 0) {
    throw createHttpError('Collected units must be greater than 0.');
  }
  if (unitsCollected > 3) {
    throw createHttpError('Collected units are unrealistically high for a single donor appointment.');
  }
  return unitsCollected;
}

function validateInventoryAllocationUnits(value) {
  const units = safeNumber(value, 0);
  if (!Number.isFinite(units) || units <= 0) {
    throw createHttpError('Inventory allocation must be greater than 0.');
  }
  if (units > 50) {
    throw createHttpError('Inventory allocation is unrealistically high for one request update.');
  }
  return units;
}

async function addBloodToInventory(BloodInventory, bloodGroup, unitsCollected, notes = '') {
  return BloodInventory.findOneAndUpdate(
    { bloodGroup },
    {
      $inc: { availableUnits: unitsCollected },
      $set: {
        sourceType: 'DONATION',
        notes: sanitizeText(notes),
        lastDonationAt: new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    },
  );
}

async function allocateBloodInventory(BloodInventory, bloodGroup, quantity) {
  const inventory = await BloodInventory.findOne({ bloodGroup });
  if (!inventory || safeNumber(inventory.availableUnits, 0) < quantity) {
    throw createHttpError(`Only ${safeNumber(inventory?.availableUnits, 0)} units are available in inventory for ${bloodGroup}.`, 409);
  }

  inventory.availableUnits = Math.max(safeNumber(inventory.availableUnits, 0) - quantity, 0);
  inventory.reservedUnits = Math.max(safeNumber(inventory.reservedUnits, 0), 0);
  await inventory.save();
  return inventory;
}

module.exports = {
  BLOOD_GROUPS,
  BLOOD_TIME_SLOTS,
  BLOOD_REQUEST_STATUSES,
  BLOOD_FULFILLMENT_STATUSES,
  BLOOD_APPOINTMENT_STATUSES,
  validateBloodGroup,
  isBloodGroupCompatible,
  getOpenMatchUnits,
  ensureBloodRequestCanBeApproved,
  ensureBloodRequestCanBePublished,
  ensureBloodRequestCanUseInventory,
  ensureDonorCanRespondToBloodRequest,
  validateBloodRequestPayload,
  validateBloodAppointmentPayload,
  ensureNoDuplicateActiveApplication,
  syncBloodRequestState,
  ensureAppointmentCanBeMatched,
  ensureAppointmentCanBeScheduled,
  ensureAppointmentCanBeCompleted,
  validateAppointmentSchedulePayload,
  validateUnitsCollected,
  validateInventoryAllocationUnits,
  addBloodToInventory,
  allocateBloodInventory,
};
