import { formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';

export const hospitalRequestTypeOptions = [
  { label: 'Blood request', value: 'BLOOD' },
  { label: 'Medical item request', value: 'ITEM' },
];

export const hospitalItemModeOptions = [
  { label: 'Choose from catalog', value: 'catalog' },
  { label: 'Enter item manually', value: 'manual' },
];

export const hospitalPriorityOptions = [
  { label: 'Emergency', value: 'EMERGENCY' },
  { label: 'High', value: 'HIGH' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'Low', value: 'LOW' },
];

export const hospitalBloodGroupOptions = [
  { label: 'A+', value: 'A+' },
  { label: 'A-', value: 'A-' },
  { label: 'B+', value: 'B+' },
  { label: 'B-', value: 'B-' },
  { label: 'AB+', value: 'AB+' },
  { label: 'AB-', value: 'AB-' },
  { label: 'O+', value: 'O+' },
  { label: 'O-', value: 'O-' },
];

export const hospitalItemCategoryOptions = [
  { label: 'Medical supplies', value: 'Medical Supplies' },
  { label: 'Medical equipment', value: 'Medical Equipment' },
];

export const hospitalUnitOptions = [
  { label: 'Piece', value: 'Piece' },
  { label: 'Box', value: 'Box' },
  { label: 'Pack', value: 'Pack' },
  { label: 'Bottle', value: 'Bottle' },
  { label: 'Set', value: 'Set' },
  { label: 'Kit', value: 'Kit' },
  { label: 'Unit', value: 'Unit' },
];

const closedStatuses = new Set(['COMPLETED', 'FULFILLED', 'CANCELLED', 'REJECTED', 'EXPIRED']);
const openStatuses = new Set([
  'PENDING',
  'APPROVED',
  'APPROVED_BLOOD',
  'OPEN',
  'MATCHED',
  'SCHEDULED',
  'IN_PROGRESS',
  'PARTIAL',
  'PARTIALLY_FULFILLED',
]);
const phonePattern = /^0\d{9}$/;

function toTrimmedString(value) {
  return String(value || '').trim();
}

function parseIsoDate(value) {
  const text = toTrimmedString(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return null;
  }

  const date = new Date(`${text}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

export function getHospitalRequestTitle(request) {
  if (!request) return 'Hospital request';
  if (String(request.requestType || '').toUpperCase() === 'BLOOD') {
    return `${request.bloodGroup || 'Blood'} donation request`;
  }
  return request.itemName || request.itemCode || 'Medical item request';
}

export function getHospitalRequestQuantity(request) {
  if (!request) return 0;
  return Number(request.quantity || request.bloodUnits || 0);
}

export function getHospitalRequestFulfilled(request) {
  if (!request) return 0;
  return Number(request.fulfilledUnits || 0);
}

export function getHospitalRequestRemaining(request) {
  if (!request) return 0;
  if (request.remainingUnits != null) {
    return Number(request.remainingUnits || 0);
  }
  return Math.max(getHospitalRequestQuantity(request) - getHospitalRequestFulfilled(request), 0);
}

export function getHospitalRequestProgress(request) {
  const total = getHospitalRequestQuantity(request);
  const fulfilled = getHospitalRequestFulfilled(request);
  if (!total) return 0;
  return Math.max(0, Math.min(100, Math.round((fulfilled / total) * 100)));
}

export function isHospitalRequestClosed(request) {
  return closedStatuses.has(String(request?.status || '').toUpperCase());
}

export function isHospitalRequestOpen(request) {
  return openStatuses.has(String(request?.status || '').toUpperCase());
}

export function isHospitalRequestUrgent(request) {
  return Boolean(request?.isUrgent) || String(request?.priority || '').toUpperCase() === 'EMERGENCY';
}

export function getHospitalRequestMeta(request) {
  if (!request) return '-';
  const pieces = [
    String(request.requestType || '').toUpperCase() === 'BLOOD'
      ? `${getHospitalRequestQuantity(request)} blood units`
      : `${getHospitalRequestQuantity(request)} ${request.unit || 'units'}`.trim(),
    request.priority ? `${toTitleCase(request.priority)} priority` : '',
    request.requiredDate ? `Needed ${formatDate(request.requiredDate)}` : '',
  ].filter(Boolean);
  return pieces.join(' | ');
}

export function getHospitalRequestStatusSummary(request) {
  const pieces = [
    `${getHospitalRequestFulfilled(request)} fulfilled`,
    request.matchedUnits ? `${request.matchedUnits} matched` : '',
    `${getHospitalRequestRemaining(request)} remaining`,
    request.fulfillmentStatus ? toTitleCase(request.fulfillmentStatus) : '',
  ].filter(Boolean);
  return pieces.join(' | ');
}

export function getHospitalRequestTimeline(request) {
  return [
    { label: 'Created', value: formatDateTime(request?.createdAt) },
    { label: 'Approved', value: formatDateTime(request?.approvedAt) },
    { label: 'Published', value: formatDateTime(request?.publishedAt) },
    { label: 'Completed', value: formatDateTime(request?.completedAt) },
    { label: 'Editable until', value: formatDateTime(request?.editableUntil) },
  ];
}

export function canHospitalEditRequest(request) {
  if (!request || String(request.status || '').toUpperCase() !== 'PENDING') {
    return false;
  }

  if (!request.editableUntil) {
    return true;
  }

  return new Date(request.editableUntil) >= new Date();
}

export function canHospitalCancelRequest(request) {
  return isHospitalRequestOpen(request);
}

export function getHospitalRequestLockMessage(request) {
  if (!request) {
    return 'This request could not be loaded.';
  }

  if (isHospitalRequestClosed(request)) {
    return 'Closed requests cannot be edited from the hospital app.';
  }

  if (!canHospitalEditRequest(request)) {
    return request.editableUntil
      ? `The edit window ended on ${formatDateTime(request.editableUntil)}.`
      : 'This request is locked for editing.';
  }

  return '';
}

export function validateHospitalRequestForm(form, selectedItem = null) {
  const errors = {};
  const quantity = Number(form.quantity || 0);

  if (!form.requestType) {
    errors.requestType = 'Choose the request type.';
  }

  if (!Number.isFinite(quantity) || quantity < 1) {
    errors.quantity = 'Requested quantity must be at least 1.';
  } else if (String(form.requestType || '').toUpperCase() === 'BLOOD' && quantity > 50) {
    errors.quantity = 'Blood units look unrealistically high for a mobile request.';
  } else if (quantity > 100000) {
    errors.quantity = 'Enter a realistic request quantity.';
  }

  if (!toTrimmedString(form.requiredDate)) {
    errors.requiredDate = 'Select the needed-by date.';
  } else if (!parseIsoDate(form.requiredDate)) {
    errors.requiredDate = 'Use the date format YYYY-MM-DD.';
  } else if (parseIsoDate(form.requiredDate) < startOfToday()) {
    errors.requiredDate = 'Needed-by date cannot be in the past.';
  }

  if (!form.priority) {
    errors.priority = 'Choose the request priority.';
  }

  if (String(form.requestType || '').toUpperCase() === 'BLOOD') {
    if (!form.bloodGroup) {
      errors.bloodGroup = 'Choose the blood group needed.';
    }
  }

  if (String(form.requestType || '').toUpperCase() === 'ITEM') {
    if (!form.itemSelectionMode) {
      errors.itemSelectionMode = 'Choose how the item will be entered.';
    }
    if (form.itemSelectionMode === 'catalog' && !form.itemMasterId) {
      errors.itemMasterId = 'Select an item from the catalog.';
    }
    if (form.itemSelectionMode === 'manual' && toTrimmedString(form.itemName).length < 2) {
      errors.itemName = 'Enter the medical item name.';
    }
    if (!selectedItem && form.itemSelectionMode === 'manual' && !form.unit) {
      errors.unit = 'Choose the quantity unit.';
    }
    if (toTrimmedString(form.authorizedPersonName).length < 3) {
      errors.authorizedPersonName = 'Enter the authorized contact name.';
    }
    if (toTrimmedString(form.authorizedPersonProfession).length < 2) {
      errors.authorizedPersonProfession = 'Enter the authorized contact role.';
    }
    if (!phonePattern.test(toTrimmedString(form.authorizedPersonPhone).replace(/\s+/g, ''))) {
      errors.authorizedPersonPhone = 'Enter a valid contact number starting with 0.';
    }
  }

  if (toTrimmedString(form.description).length > 500) {
    errors.description = 'Keep the note under 500 characters.';
  }

  return errors;
}

export function validateHospitalRequestUpdateForm(form, request) {
  const errors = {};
  const quantity = Number(form.quantity || 0);

  if (!canHospitalEditRequest(request)) {
    errors.form = getHospitalRequestLockMessage(request);
    return errors;
  }

  if (!Number.isFinite(quantity) || quantity < 1) {
    errors.quantity = 'Requested quantity must be at least 1.';
  } else if (quantity < getHospitalRequestFulfilled(request)) {
    errors.quantity = 'Requested quantity cannot be below the fulfilled amount.';
  }

  if (!form.priority) {
    errors.priority = 'Choose the request priority.';
  }

  if (!toTrimmedString(form.requiredDate)) {
    errors.requiredDate = 'Select the needed-by date.';
  } else if (!parseIsoDate(form.requiredDate)) {
    errors.requiredDate = 'Use the date format YYYY-MM-DD.';
  } else if (parseIsoDate(form.requiredDate) < startOfToday()) {
    errors.requiredDate = 'Needed-by date cannot be in the past.';
  }

  if (toTrimmedString(form.description).length > 500) {
    errors.description = 'Keep the note under 500 characters.';
  }

  return errors;
}

export function buildHospitalRequestPayload(form, selectedItem) {
  const requestType = String(form.requestType || 'BLOOD').toUpperCase();
  const quantity = Number(form.quantity || 0);

  return {
    requestType,
    itemSelectionMode: requestType === 'ITEM' ? String(form.itemSelectionMode || 'catalog').toUpperCase() : null,
    itemMasterId:
      requestType === 'ITEM' && form.itemSelectionMode === 'catalog' && form.itemMasterId
        ? String(form.itemMasterId)
        : null,
    itemName:
      requestType === 'ITEM' && form.itemSelectionMode === 'manual'
        ? toTrimmedString(form.itemName)
        : null,
    itemCategory:
      requestType === 'ITEM'
        ? selectedItem?.category || form.itemCategory || null
        : null,
    preferredBrand:
      requestType === 'ITEM'
        ? toTrimmedString(form.preferredBrand) || null
        : null,
    authorizedPersonName:
      requestType === 'ITEM'
        ? toTrimmedString(form.authorizedPersonName) || null
        : null,
    authorizedPersonProfession:
      requestType === 'ITEM'
        ? toTrimmedString(form.authorizedPersonProfession) || null
        : null,
    authorizedPersonPhone:
      requestType === 'ITEM'
        ? toTrimmedString(form.authorizedPersonPhone) || null
        : null,
    quantity,
    bloodUnits: requestType === 'BLOOD' ? quantity : null,
    unit:
      requestType === 'BLOOD'
        ? 'Units'
        : selectedItem?.unit || form.unit || 'Unit',
    bloodGroup: requestType === 'BLOOD' ? form.bloodGroup : null,
    priority: form.priority || 'MEDIUM',
    isUrgent: Boolean(form.isUrgent || form.priority === 'EMERGENCY'),
    description: toTrimmedString(form.description) || null,
    requiredDate: form.requiredDate,
  };
}

export function buildHospitalRequestUpdatePayload(form) {
  return {
    quantity: Number(form.quantity || 0),
    priority: form.priority,
    isUrgent: Boolean(form.isUrgent || form.priority === 'EMERGENCY'),
    description: toTrimmedString(form.description) || '',
    requiredDate: form.requiredDate,
  };
}
