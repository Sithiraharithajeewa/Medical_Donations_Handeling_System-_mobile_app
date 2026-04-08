import { formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';

export const bloodQueueFilters = [
  { label: 'Requests', value: 'request' },
  { label: 'Responses', value: 'appointment' },
];

export const bloodWorkflowSlots = [
  { label: 'Morning', value: 'MORNING' },
  { label: 'Afternoon', value: 'AFTERNOON' },
  { label: 'Evening', value: 'EVENING' },
];

function asNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeText(value) {
  return String(value || '').trim();
}

function isValidIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(normalizeText(value));
}

function isFutureOrToday(value) {
  if (!isValidIsoDate(value)) {
    return false;
  }

  const input = new Date(`${normalizeText(value)}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return input >= today;
}

export function getBloodRequestTitle(item) {
  return `${item.requestedBloodGroup || item.bloodGroup || 'Blood'} request`;
}

export function getBloodRequestSubtitle(item) {
  const units = asNumber(item.quantity || item.bloodUnits, 0);
  return `${item.hospitalName || '-'} | ${units} units`;
}

export function getBloodRequestSummary(item) {
  const remaining = asNumber(item.remainingUnits, asNumber(item.quantity || item.bloodUnits, 0));
  const matched = asNumber(item.matchedUnits, 0);
  return `${remaining} remaining | ${matched} matched | ${asNumber(item.fulfilledUnits, 0)} completed`;
}

export function getBloodRequestMeta(item) {
  const pieces = [
    item.requiredDate ? `Needed ${formatDate(item.requiredDate)}` : '',
    item.priority ? `${toTitleCase(item.priority)} priority` : '',
    item.fulfillmentStatus ? toTitleCase(item.fulfillmentStatus.replace(/_/g, ' ')) : '',
  ].filter(Boolean);

  return pieces.join(' | ');
}

export function getBloodAppointmentTitle(item) {
  return item.fullName || item.donorName || 'Donor response';
}

export function getBloodAppointmentSubtitle(item) {
  return `${item.hospitalName || '-'} | ${item.requestedBloodGroup || item.donorBloodGroup || '-'}`;
}

export function getBloodAppointmentMeta(item) {
  const dateValue = item.appointmentDate ? formatDate(item.appointmentDate) : '-';
  return `${dateValue} | ${item.timeSlot || '-'}`;
}

export function getRequestActionState(request) {
  const status = String(request?.status || '').toUpperCase();
  const remaining = asNumber(request?.remainingUnits, asNumber(request?.quantity || request?.bloodUnits, 0));
  const inventory = asNumber(request?.availableInInventory, 0);

  return {
    canApprove: status === 'PENDING',
    canPublish: status === 'APPROVED_BLOOD',
    canReject: status === 'PENDING',
    canAllocateInventory: ['APPROVED_BLOOD', 'OPEN', 'PARTIAL'].includes(status) && remaining > 0 && inventory > 0,
    remaining,
    inventory,
  };
}

export function getAppointmentActionState(appointment) {
  const status = String(appointment?.status || '').toUpperCase();

  return {
    canMatch: status === 'APPLIED',
    canSchedule: status === 'MATCHED',
    canReject: ['APPLIED', 'MATCHED', 'SCHEDULED'].includes(status),
    canComplete: status === 'SCHEDULED',
  };
}

export function validateBloodManagerRequestAction(mode, values, context) {
  const errors = {};

  if (mode === 'reject') {
    if (normalizeText(values.remarks).length < 5) {
      errors.remarks = 'Add a clear reason before rejecting the request.';
    }
  }

  if (mode === 'inventory') {
    const units = asNumber(values.units, 0);
    if (!Number.isFinite(units) || units <= 0) {
      errors.units = 'Enter an inventory allocation greater than 0.';
    } else if (units > asNumber(context.inventory, 0)) {
      errors.units = `Only ${context.inventory} units are available in inventory.`;
    } else if (units > asNumber(context.remaining, 0)) {
      errors.units = `Only ${context.remaining} units are still required.`;
    }
  }

  return errors;
}

export function validateBloodManagerAppointmentAction(mode, values, appointment) {
  const errors = {};

  if (mode === 'schedule') {
    if (!normalizeText(values.appointmentDate)) {
      errors.appointmentDate = 'Appointment date is required.';
    } else if (!isValidIsoDate(values.appointmentDate)) {
      errors.appointmentDate = 'Use the date format YYYY-MM-DD.';
    } else if (!isFutureOrToday(values.appointmentDate)) {
      errors.appointmentDate = 'Choose today or a future date.';
    }

    if (!normalizeText(values.timeSlot)) {
      errors.timeSlot = 'Choose a time slot.';
    }
  }

  if (mode === 'reject') {
    if (normalizeText(values.remarks).length < 5) {
      errors.remarks = 'Add a clear reason before rejecting this donor response.';
    }
  }

  if (mode === 'complete') {
    const units = asNumber(values.units, 0);
    if (!Number.isFinite(units) || units <= 0) {
      errors.units = 'Collected units must be greater than 0.';
    } else if (units > asNumber(appointment?.plannedUnits, 1)) {
      errors.units = `Only ${appointment?.plannedUnits || 1} unit(s) can be completed for this donor appointment.`;
    }
  }

  return errors;
}

export function getWorkflowMeta(item, kind) {
  if (kind === 'request') {
    return getBloodRequestMeta(item);
  }

  return [
    item.status ? toTitleCase(item.status) : '',
    item.scheduledAt ? `Scheduled ${formatDateTime(item.scheduledAt)}` : '',
  ].filter(Boolean).join(' | ');
}
