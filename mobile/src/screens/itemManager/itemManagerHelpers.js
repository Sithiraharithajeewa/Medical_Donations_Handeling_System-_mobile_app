import { formatDateTime, toTitleCase } from '../../utils/formatters';

const requestReviewStatuses = new Set(['PENDING']);
const requestFulfillmentStatuses = new Set(['OPEN', 'PARTIAL', 'APPROVED', 'IN_PROGRESS', 'PARTIALLY_FULFILLED']);
const requestClosedStatuses = new Set(['COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED']);
const donationReviewStatuses = new Set(['PENDING']);

function toTrimmedString(value) {
  return String(value || '').trim();
}

function safeNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

export function getItemManagerTitle(item, kind) {
  if (!item) {
    return 'Queue item';
  }

  if (kind === 'request') {
    return item.itemName || item.itemCode || 'Hospital item request';
  }

  return item.itemName || 'Donated medical item';
}

export function getItemManagerSubtitle(item, kind) {
  if (!item) {
    return '-';
  }

  if (kind === 'request') {
    return `${safeNumber(item.quantity, 0)} ${item.unit || 'units'} • ${item.hospitalName || 'Hospital'}`;
  }

  return `${safeNumber(item.quantity, 0)} ${item.unit || 'units'} • ${item.donorName || 'Donor'}`;
}

export function getItemManagerDecisionState(item, kind) {
  if (!item) {
    return {
      stageLabel: 'Unavailable',
      canApprove: false,
      canReject: false,
      canFulfill: false,
      canReceive: false,
      canFinalize: false,
      helperMessage: 'This record is no longer available.',
    };
  }

  const status = String(item.status || item.workflowStage || '').toUpperCase();

  if (kind === 'request') {
    if (requestReviewStatuses.has(status)) {
      return {
        stageLabel: 'Pending review',
        canApprove: true,
        canReject: true,
        canFulfill: false,
        canReceive: false,
        canFinalize: false,
        helperMessage: 'Approve to publish this request for inventory or donor fulfillment.',
      };
    }

    if (requestFulfillmentStatuses.has(status)) {
      return {
        stageLabel: 'Active fulfillment',
        canApprove: false,
        canReject: false,
        canFulfill: safeNumber(item.remainingUnits, item.quantity) > 0,
        canReceive: false,
        canFinalize: false,
        helperMessage:
          safeNumber(item.remainingUnits, item.quantity) > 0
            ? 'Use available inventory carefully and never exceed the remaining quantity.'
            : 'This request is already fully covered.',
      };
    }

    if (requestClosedStatuses.has(status)) {
      return {
        stageLabel: toTitleCase(status),
        canApprove: false,
        canReject: false,
        canFulfill: false,
        canReceive: false,
        canFinalize: false,
        helperMessage: 'Closed requests are read-only in the manager app.',
      };
    }
  }

  if (donationReviewStatuses.has(status)) {
    return {
      stageLabel: 'Pending review',
      canApprove: true,
      canReject: true,
      canFulfill: false,
      canReceive: false,
      canFinalize: false,
      helperMessage: 'Review the donor item details before approving delivery.',
    };
  }

  if (status === 'APPROVED') {
    return {
      stageLabel: 'Approved for delivery',
      canApprove: false,
      canReject: false,
      canFulfill: false,
      canReceive: true,
      canFinalize: false,
      helperMessage: 'Mark the donation as received once the item arrives physically.',
    };
  }

  if (status === 'RECEIVED') {
    return {
      stageLabel: 'Received at hospital',
      canApprove: false,
      canReject: false,
      canFulfill: false,
      canReceive: false,
      canFinalize: true,
      helperMessage: 'Finalize after the item is verified and the workflow is complete.',
    };
  }

  return {
    stageLabel: toTitleCase(status || 'Completed'),
    canApprove: false,
    canReject: false,
    canFulfill: false,
    canReceive: false,
    canFinalize: false,
    helperMessage: 'This donation is already closed.',
  };
}

export function validateItemManagerAction({ kind, action, item, remarks, quantity }) {
  const errors = {};
  const trimmedRemarks = toTrimmedString(remarks);
  const numericQuantity = safeNumber(quantity, 0);

  if (action === 'reject' && trimmedRemarks.length < 5) {
    errors.remarks = kind === 'request'
      ? 'Add a short rejection reason for the hospital.'
      : 'Add a short rejection reason for the donor.';
  }

  if (action === 'fulfill') {
    const remaining = safeNumber(item?.remainingUnits, item?.quantity);
    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
      errors.quantity = 'Enter a fulfillment quantity greater than 0.';
    } else if (numericQuantity > remaining) {
      errors.quantity = `You can fulfill at most ${remaining} units.`;
    }
  }

  return errors;
}

export function getMatchingInventorySummary(matches = []) {
  const total = matches.reduce((sum, item) => sum + safeNumber(item.availableQuantity, 0), 0);
  if (!matches.length) {
    return 'No matching stock is currently available.';
  }

  return `${total} units available across ${matches.length} stock record${matches.length > 1 ? 's' : ''}.`;
}

export function getWorkflowMeta(item) {
  return formatDateTime(item?.updatedAt || item?.createdAt);
}
