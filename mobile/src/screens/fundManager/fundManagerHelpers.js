import { formatCurrency, formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';

export const fundReviewFilters = [
  { label: 'Pending review', value: 'PENDING_VERIFICATION' },
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Rejected', value: 'REJECTED' },
];

export function getFundDonationTitle(donation) {
  if (!donation) {
    return 'Fund donation';
  }

  return donation.donorName || donation.hospitalName || 'Fund donation';
}

export function getFundDonationSubtitle(donation) {
  if (!donation) {
    return '-';
  }

  return `${formatCurrency(donation.amount)} | ${donation.hospitalName || 'Hospital support'}`;
}

export function getFundDonationSummary(donation) {
  if (!donation) {
    return '';
  }

  const parts = [
    donation.paymentMethod ? toTitleCase(donation.paymentMethod) : '',
    donation.paymentReference ? `Ref ${donation.paymentReference}` : '',
    donation.reviewNote || donation.remarks || '',
  ].filter(Boolean);

  return parts.join(' | ');
}

export function getFundDonationMeta(donation) {
  if (!donation) {
    return '-';
  }

  const time = donation.verifiedAt || donation.rejectedAt || donation.createdAt;
  return `${formatDateTime(time)} | ${formatDate(donation.paymentDate)}`;
}

export function getFundDonationHospitalMeta(donation) {
  if (!donation) {
    return '-';
  }

  return `${formatCurrency(donation.amount)} | ${formatDateTime(donation.verifiedAt || donation.createdAt)}`;
}

export function isFundDonationPending(donation) {
  return String(donation?.status || '').toUpperCase() === 'PENDING_VERIFICATION';
}
