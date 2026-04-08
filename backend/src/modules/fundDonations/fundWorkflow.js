const { createHttpError, sanitizeText, safeNumber } = require('../hospitalRequests/requestWorkflow');

const PAYMENT_METHODS = Object.freeze({
  BANK_TRANSFER: 'BANK_TRANSFER',
  ONLINE_BANKING: 'ONLINE_BANKING',
  CASH_DEPOSIT: 'CASH_DEPOSIT',
  CARD_PAYMENT: 'CARD_PAYMENT',
});

const DONATION_STATUSES = Object.freeze({
  PENDING_VERIFICATION: 'PENDING_VERIFICATION',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
});

const REVIEWABLE_DONATION_STATUSES = new Set([DONATION_STATUSES.PENDING_VERIFICATION, 'PENDING']);

function normalizePaymentMethod(value) {
  const raw = sanitizeText(value).toUpperCase().replace(/\s+/g, '_');
  if (PAYMENT_METHODS[raw]) {
    return PAYMENT_METHODS[raw];
  }

  const aliases = {
    'BANK_TRANSFER_/_ONLINE_BANKING': PAYMENT_METHODS.ONLINE_BANKING,
    BANK_TRANSFER___ONLINE_BANKING: PAYMENT_METHODS.ONLINE_BANKING,
    BANK_TRANSFER__ONLINE_BANKING: PAYMENT_METHODS.ONLINE_BANKING,
    BANK_TRANSFER_ONLINE_BANKING: PAYMENT_METHODS.ONLINE_BANKING,
    TRANSFER: PAYMENT_METHODS.BANK_TRANSFER,
    ONLINE: PAYMENT_METHODS.ONLINE_BANKING,
    CASH: PAYMENT_METHODS.CASH_DEPOSIT,
    CARD: PAYMENT_METHODS.CARD_PAYMENT,
  };

  return aliases[raw] || '';
}

function formatPaymentMethod(method) {
  switch (method) {
    case PAYMENT_METHODS.BANK_TRANSFER:
      return 'Bank Transfer';
    case PAYMENT_METHODS.ONLINE_BANKING:
      return 'Online Banking';
    case PAYMENT_METHODS.CASH_DEPOSIT:
      return 'Cash Deposit';
    case PAYMENT_METHODS.CARD_PAYMENT:
      return 'Card Payment';
    default:
      return '';
  }
}

function parsePaymentDate(value) {
  const text = sanitizeText(value);
  if (!text) {
    throw createHttpError('Payment date is required.');
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw createHttpError('Payment date must use the YYYY-MM-DD format.');
  }

  const date = new Date(`${text}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw createHttpError('Payment date is invalid.');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date > today) {
    throw createHttpError('Payment date cannot be in the future.');
  }

  return date;
}

function validateFundDonationInput(payload) {
  const amount = safeNumber(payload.amount, 0);
  const donationPurpose = sanitizeText(payload.donationPurpose || 'DIRECT_HOSPITAL_SUPPORT').toUpperCase();
  const paymentMethod = normalizePaymentMethod(payload.paymentMethod);
  const paymentReference = sanitizeText(payload.paymentReference || payload.transactionId);
  const paymentDate = parsePaymentDate(payload.paymentDate);
  const bankName = sanitizeText(payload.bankName);
  const branchName = sanitizeText(payload.branchName);
  const accountHolderName = sanitizeText(payload.accountHolderName);
  const paymentSlipUrl = sanitizeText(payload.paymentSlipUrl);
  const reviewNote = sanitizeText(payload.remarks || payload.reviewNote);
  const hospitalName = sanitizeText(payload.hospitalName);

  if (!Number.isFinite(amount) || amount < 100) {
    throw createHttpError('Donation amount must be at least LKR 100.');
  }

  if (amount > 10000000) {
    throw createHttpError('Donation amount is unrealistically high.');
  }

  if (!paymentMethod) {
    throw createHttpError('Payment method is invalid.');
  }

  if (hospitalName.length < 3) {
    throw createHttpError('Choose the hospital you are supporting.');
  }

  if (paymentReference.length < 4) {
    throw createHttpError('Enter the payment reference or confirmation number.');
  }

  if (!paymentSlipUrl) {
    throw createHttpError('Payment proof is required before submitting a fund donation.');
  }

  if (!bankName || bankName.length < 2) {
    throw createHttpError('Bank or payment platform name is required.');
  }

  if (
    [PAYMENT_METHODS.BANK_TRANSFER, PAYMENT_METHODS.CASH_DEPOSIT].includes(paymentMethod) &&
    branchName.length < 2
  ) {
    throw createHttpError('Branch name is required for this payment method.');
  }

  if (
    [PAYMENT_METHODS.BANK_TRANSFER, PAYMENT_METHODS.CASH_DEPOSIT].includes(paymentMethod) &&
    accountHolderName.length < 3
  ) {
    throw createHttpError('Account holder name is required for this payment method.');
  }

  if (reviewNote && reviewNote.length > 500) {
    throw createHttpError('Keep the donor note under 500 characters.');
  }

  return {
    amount,
    donationPurpose,
    paymentMethod,
    paymentMethodLabel: formatPaymentMethod(paymentMethod),
    paymentReference,
    paymentDate,
    hospitalName,
    bankName,
    branchName,
    accountHolderName,
    paymentSlipUrl,
    remarks: reviewNote,
  };
}

function ensureFundDonationReviewable(donation) {
  if (!donation) {
    throw createHttpError('Fund donation not found.', 404);
  }

  if (!REVIEWABLE_DONATION_STATUSES.has(String(donation.status || '').toUpperCase())) {
    throw createHttpError('This fund donation already has a final review decision.', 409);
  }
}

async function ensureNoDuplicatePendingFundDonation(FundDonationModel, donorId, paymentReference) {
  const existing = await FundDonationModel.findOne({
    donorId,
    paymentReference,
    status: { $in: [DONATION_STATUSES.PENDING_VERIFICATION, 'PENDING'] },
  }).lean();

  if (existing) {
    throw createHttpError('A donation with this payment reference is already waiting for review.', 409);
  }
}

module.exports = {
  DONATION_STATUSES,
  PAYMENT_METHODS,
  normalizePaymentMethod,
  formatPaymentMethod,
  validateFundDonationInput,
  ensureFundDonationReviewable,
  ensureNoDuplicatePendingFundDonation,
};
