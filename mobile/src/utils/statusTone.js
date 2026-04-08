export function getStatusTone(status) {
  const value = String(status || '').toUpperCase();

  if (
    ['COMPLETED', 'VERIFIED', 'FULFILLED', 'CONFIRMED', 'ACTIVE', 'FUNDED'].includes(
      value,
    )
  ) {
    return 'success';
  }

  if (
    [
      'PENDING',
      'APPROVED',
      'APPROVED_BLOOD',
      'APPROVED_FUND',
      'OPEN',
      'PARTIAL',
      'PARTIALLY_FUNDED',
      'PARTIALLY_FULFILLED',
      'IN_PROGRESS',
      'AWAITING_REVIEW',
      'PENDING_REVIEW',
      'PENDING_VERIFICATION',
      'APPROVED_FOR_FULFILLMENT',
      'OPEN_FOR_DONORS',
      'APPROVED_FOR_DELIVERY',
      'RECEIVED',
      'RECEIVED_AT_HOSPITAL',
      'APPLIED',
      'SCHEDULED',
      'MATCHED',
      'ARRIVED',
      'VISIBLE_TO_DONORS',
    ].includes(value)
  ) {
    return 'warning';
  }

  if (['REJECTED', 'CANCELLED', 'EXPIRED', 'NO_SHOW', 'DELETED'].includes(value)) {
    return 'danger';
  }

  return 'info';
}
