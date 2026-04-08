const ITEM_REQUEST_STATUSES = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  OPEN: 'OPEN',
  PARTIAL: 'PARTIAL',
  COMPLETED: 'COMPLETED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
});

const ITEM_REQUEST_PRIORITIES = Object.freeze({
  EMERGENCY: 'EMERGENCY',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
});

const OPEN_REQUEST_STATUSES = new Set([
  ITEM_REQUEST_STATUSES.PENDING,
  ITEM_REQUEST_STATUSES.APPROVED,
  'APPROVED_BLOOD',
  ITEM_REQUEST_STATUSES.OPEN,
  'MATCHED',
  'SCHEDULED',
  'IN_PROGRESS',
  ITEM_REQUEST_STATUSES.PARTIAL,
  'PARTIALLY_FULFILLED',
]);

const CLOSED_REQUEST_STATUSES = new Set([
  ITEM_REQUEST_STATUSES.COMPLETED,
  ITEM_REQUEST_STATUSES.EXPIRED,
  ITEM_REQUEST_STATUSES.CANCELLED,
  ITEM_REQUEST_STATUSES.REJECTED,
]);

const DEFAULT_EDIT_WINDOW_MINUTES = 30;
const VALID_BLOOD_GROUPS = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function safeNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function sanitizeText(value, fallback = '') {
  const text = String(value ?? fallback).trim();
  return text;
}

function parseDateOnly(value, fieldLabel = 'Date') {
  const text = sanitizeText(value);
  if (!text) {
    throw createHttpError(`${fieldLabel} is required.`);
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw createHttpError(`${fieldLabel} must use the YYYY-MM-DD format.`);
  }

  const date = new Date(`${text}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError(`${fieldLabel} is invalid.`);
  }

  return date;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function validateFutureOrTodayDate(value, fieldLabel = 'Date') {
  const date = parseDateOnly(value, fieldLabel);
  if (date < startOfToday()) {
    throw createHttpError(`${fieldLabel} cannot be in the past.`);
  }

  return date;
}

function validatePhoneNumber(value, fieldLabel = 'Phone number') {
  const text = sanitizeText(value);
  if (!text) {
    throw createHttpError(`${fieldLabel} is required.`);
  }

  const digits = text.replace(/\s+/g, '');
  if (!/^0\d{9}$/.test(digits)) {
    throw createHttpError(`${fieldLabel} must be a valid mobile number starting with 0.`);
  }

  return digits;
}

function normalizePriority(priority, isUrgent = false) {
  const next = sanitizeText(priority).toUpperCase();
  if (next && ITEM_REQUEST_PRIORITIES[next]) {
    return next;
  }

  return isUrgent ? ITEM_REQUEST_PRIORITIES.EMERGENCY : ITEM_REQUEST_PRIORITIES.MEDIUM;
}

function isClosedRequestStatus(status) {
  return CLOSED_REQUEST_STATUSES.has(String(status || '').toUpperCase());
}

function isOpenRequestStatus(status) {
  return OPEN_REQUEST_STATUSES.has(String(status || '').toUpperCase());
}

function isExpiredRequest(request) {
  if (!request?.requiredDate || isClosedRequestStatus(request.status)) {
    return false;
  }

  const requiredDate = new Date(request.requiredDate);
  const cutoff = startOfToday();
  return requiredDate < cutoff && safeNumber(request.remainingUnits, 0) > 0;
}

async function expireActiveRequests(RequestModel) {
  const cutoff = startOfToday();

  await RequestModel.updateMany(
    {
      status: {
        $in: [
          ITEM_REQUEST_STATUSES.PENDING,
          ITEM_REQUEST_STATUSES.APPROVED,
          'APPROVED_BLOOD',
          ITEM_REQUEST_STATUSES.OPEN,
          'MATCHED',
          'SCHEDULED',
          'IN_PROGRESS',
          ITEM_REQUEST_STATUSES.PARTIAL,
          'PARTIALLY_FULFILLED',
        ],
      },
      requiredDate: { $lt: cutoff },
      remainingUnits: { $gt: 0 },
    },
    {
      $set: {
        status: ITEM_REQUEST_STATUSES.EXPIRED,
        fulfillmentStatus: ITEM_REQUEST_STATUSES.EXPIRED,
        closedAt: new Date(),
        modificationMessage: 'Request expired before full fulfillment.',
      },
    },
  );
}

function getEditableUntil(baseDate = new Date()) {
  const value = new Date(baseDate);
  value.setMinutes(value.getMinutes() + DEFAULT_EDIT_WINDOW_MINUTES);
  return value;
}

function canHospitalEditRequest(request) {
  if (!request) {
    return false;
  }

  const status = String(request.status || '').toUpperCase();
  if (![ITEM_REQUEST_STATUSES.PENDING].includes(status)) {
    return false;
  }

  if (!request.editableUntil) {
    return true;
  }

  return new Date(request.editableUntil) >= new Date();
}

function canHospitalCancelRequest(request) {
  if (!request) {
    return false;
  }

  return isOpenRequestStatus(request.status);
}

function ensureHospitalCanEdit(request) {
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }

  if (!canHospitalEditRequest(request)) {
    throw createHttpError('This request can no longer be edited from the hospital app.', 409);
  }

  if (isExpiredRequest(request)) {
    throw createHttpError('Expired requests cannot be edited.', 409);
  }
}

function ensureHospitalCanCancel(request) {
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }

  if (!canHospitalCancelRequest(request)) {
    throw createHttpError('This request can no longer be cancelled.', 409);
  }
}

function ensureManagerCanReview(request) {
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }

  if (String(request.requestType || '').toUpperCase() !== 'ITEM') {
    throw createHttpError('Only item requests can be reviewed in this flow.', 409);
  }

  if (String(request.status || '').toUpperCase() !== ITEM_REQUEST_STATUSES.PENDING) {
    throw createHttpError('Only pending requests can be reviewed.', 409);
  }

  if (isExpiredRequest(request)) {
    throw createHttpError('Expired requests cannot be reviewed.', 409);
  }
}

function ensureManagerCanFulfill(request) {
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }

  const status = String(request.status || '').toUpperCase();
  if (![ITEM_REQUEST_STATUSES.OPEN, ITEM_REQUEST_STATUSES.PARTIAL, ITEM_REQUEST_STATUSES.APPROVED].includes(status)) {
    throw createHttpError('Only open or partial requests can be fulfilled.', 409);
  }

  if (isExpiredRequest(request)) {
    throw createHttpError('Expired requests cannot be fulfilled.', 409);
  }

  if (safeNumber(request.remainingUnits, request.quantity) <= 0) {
    throw createHttpError('This request is already fully fulfilled.', 409);
  }
}

function ensureDonorCanRespond(request) {
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }

  if (isClosedRequestStatus(request.status) || isExpiredRequest(request)) {
    throw createHttpError('This request is no longer open for donor action.', 409);
  }

  if (safeNumber(request.remainingUnits, request.quantity) <= 0) {
    throw createHttpError('This request is already fully covered.', 409);
  }
}

function validateHospitalRequestInput(payload, selectedItem = null) {
  const requestType = sanitizeText(payload.requestType || 'ITEM').toUpperCase();
  const quantity = safeNumber(payload.quantity || payload.bloodUnits, 0);

  if (!['ITEM', 'BLOOD'].includes(requestType)) {
    throw createHttpError('Request type is invalid.');
  }

  if (!Number.isFinite(quantity) || quantity < 1) {
    throw createHttpError('Requested quantity must be at least 1.');
  }

  if (quantity > 100000) {
    throw createHttpError('Requested quantity is unrealistically high.');
  }

  const requiredDate = validateFutureOrTodayDate(payload.requiredDate, 'Needed-by date');
  const isUrgent = Boolean(payload.isUrgent) || normalizePriority(payload.priority) === ITEM_REQUEST_PRIORITIES.EMERGENCY;
  const priority = normalizePriority(payload.priority, isUrgent);
  const description = sanitizeText(payload.description);

  if (description && description.length > 500) {
    throw createHttpError('Description must stay under 500 characters.');
  }

  if (requestType === 'BLOOD') {
    const bloodGroup = sanitizeText(payload.bloodGroup).toUpperCase();
    if (!bloodGroup) {
      throw createHttpError('Blood group is required for blood requests.');
    }
    if (!VALID_BLOOD_GROUPS.has(bloodGroup)) {
      throw createHttpError('Blood group is invalid.');
    }

    return {
      requestType,
      quantity,
      bloodUnits: quantity,
      unit: 'Units',
      bloodGroup,
      priority,
      isUrgent,
      requiredDate,
      description,
    };
  }

  const itemSelectionMode = sanitizeText(payload.itemSelectionMode || 'CATALOG').toUpperCase();
  const itemName =
    itemSelectionMode === 'CATALOG'
      ? sanitizeText(selectedItem?.itemName || selectedItem?.name)
      : sanitizeText(payload.itemName);

  if (itemSelectionMode === 'CATALOG' && !payload.itemMasterId) {
    throw createHttpError('Select a catalog item.');
  }

  if (!itemName || itemName.length < 2) {
    throw createHttpError('Item name is required.');
  }

  const authorizedPersonName = sanitizeText(payload.authorizedPersonName);
  const authorizedPersonProfession = sanitizeText(payload.authorizedPersonProfession);
  const authorizedPersonPhone = validatePhoneNumber(payload.authorizedPersonPhone, 'Authorized contact phone');

  if (!authorizedPersonName || authorizedPersonName.length < 3) {
    throw createHttpError('Authorized contact name is required.');
  }

  if (!authorizedPersonProfession || authorizedPersonProfession.length < 2) {
    throw createHttpError('Authorized contact role is required.');
  }

  const unit =
    itemSelectionMode === 'CATALOG'
      ? sanitizeText(selectedItem?.unit || payload.unit || 'Unit')
      : sanitizeText(payload.unit || 'Unit');

  if (!unit) {
    throw createHttpError('Quantity unit is required.');
  }

  return {
    requestType,
    itemSelectionMode,
    itemMasterId: payload.itemMasterId || null,
    itemName,
    itemCode: sanitizeText(selectedItem?.itemCode || selectedItem?.code || payload.itemCode),
    itemCategory: sanitizeText(selectedItem?.category || payload.itemCategory || 'Medical Supplies'),
    preferredBrand: sanitizeText(payload.preferredBrand),
    authorizedPersonName,
    authorizedPersonProfession,
    authorizedPersonPhone,
    quantity,
    unit,
    priority,
    isUrgent,
    requiredDate,
    description,
  };
}

function buildUpdatedRequestFields(payload, existingRequest) {
  ensureHospitalCanEdit(existingRequest);

  const quantity = safeNumber(payload.quantity ?? existingRequest.quantity, existingRequest.quantity);
  if (!Number.isFinite(quantity) || quantity < 1) {
    throw createHttpError('Requested quantity must be at least 1.');
  }

  if (quantity < safeNumber(existingRequest.fulfilledUnits, 0)) {
    throw createHttpError('Requested quantity cannot be below the already fulfilled amount.', 409);
  }

  const requiredDate = payload.requiredDate
    ? validateFutureOrTodayDate(payload.requiredDate, 'Needed-by date')
    : new Date(existingRequest.requiredDate);
  const isUrgent =
    typeof payload.isUrgent === 'boolean'
      ? payload.isUrgent
      : Boolean(existingRequest.isUrgent);
  const priority = normalizePriority(payload.priority || existingRequest.priority, isUrgent);
  const description = payload.description != null ? sanitizeText(payload.description) : existingRequest.description;

  if (description && description.length > 500) {
    throw createHttpError('Description must stay under 500 characters.');
  }

  const next = {
    quantity,
    bloodUnits: String(existingRequest.requestType || '').toUpperCase() === 'BLOOD' ? quantity : existingRequest.bloodUnits,
    remainingUnits: Math.max(quantity - safeNumber(existingRequest.fulfilledUnits, 0), 0),
    priority,
    isUrgent,
    requiredDate,
    description,
    modificationMessage: 'Updated from the hospital mobile request flow.',
  };

  return next;
}

function applyFulfillmentProgress(request, quantityDelta) {
  const delta = safeNumber(quantityDelta, 0);
  if (!Number.isFinite(delta) || delta <= 0) {
    throw createHttpError('Fulfillment quantity must be greater than 0.');
  }

  const remainingUnits = safeNumber(request.remainingUnits, request.quantity);
  if (delta > remainingUnits) {
    throw createHttpError(`You cannot fulfill more than the remaining quantity (${remainingUnits}).`, 409);
  }

  request.fulfilledUnits = safeNumber(request.fulfilledUnits, 0) + delta;
  request.remainingUnits = Math.max(safeNumber(request.quantity, 0) - request.fulfilledUnits, 0);

  if (request.remainingUnits <= 0) {
    request.status = ITEM_REQUEST_STATUSES.COMPLETED;
    request.fulfillmentStatus = ITEM_REQUEST_STATUSES.COMPLETED;
    request.completedAt = new Date();
    request.closedAt = new Date();
  } else {
    request.status = ITEM_REQUEST_STATUSES.PARTIAL;
    request.fulfillmentStatus = ITEM_REQUEST_STATUSES.PARTIAL;
  }

  return request;
}

module.exports = {
  ITEM_REQUEST_PRIORITIES,
  ITEM_REQUEST_STATUSES,
  CLOSED_REQUEST_STATUSES,
  DEFAULT_EDIT_WINDOW_MINUTES,
  safeNumber,
  sanitizeText,
  validatePhoneNumber,
  validateFutureOrTodayDate,
  normalizePriority,
  isClosedRequestStatus,
  isOpenRequestStatus,
  isExpiredRequest,
  expireActiveRequests,
  getEditableUntil,
  canHospitalEditRequest,
  canHospitalCancelRequest,
  ensureHospitalCanEdit,
  ensureHospitalCanCancel,
  ensureManagerCanReview,
  ensureManagerCanFulfill,
  ensureDonorCanRespond,
  validateHospitalRequestInput,
  buildUpdatedRequestFields,
  applyFulfillmentProgress,
  createHttpError,
};
