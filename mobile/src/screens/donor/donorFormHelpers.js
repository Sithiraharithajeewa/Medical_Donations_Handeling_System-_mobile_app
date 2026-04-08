import {
  isValidEmail as isSharedValidEmail,
  isValidLocalPhone,
  isValidPostalCode as isSharedValidPostalCode,
  toTrimmedString,
} from '../../utils/validation';

export const donorRequestFilters = ['All', 'Blood', 'Item'];

export const donationTypeOptions = [
  { label: 'Regular', value: 'REGULAR' },
  { label: 'Replacement', value: 'REPLACEMENT' },
];

export const timeSlotOptions = [
  { label: 'Morning', value: 'MORNING' },
  { label: 'Afternoon', value: 'AFTERNOON' },
  { label: 'Evening', value: 'EVENING' },
];

export const genderOptions = [
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
  { label: 'Other', value: 'Other' },
];

export const recentOptions = [
  'Tattooing',
  'Ear Piercing',
  'Dental Extraction',
  'Surgery',
  'Travel Abroad',
  'Blood Transfusion',
];

export const currentHealthOptions = [
  'Fever / Cold',
  'On Medication',
  'Pregnant',
  'Breastfeeding',
  'Chronic Disease',
  'Diabetes',
  'Heart Condition',
  'Allergies',
];

export const infectiousOptions = [
  'HIV / AIDS',
  'Hepatitis B',
  'Hepatitis C',
  'Malaria (6 months)',
  'Tuberculosis',
  'Sexually Transmitted Disease',
  'Typhoid (1 year)',
  'Jaundice (1 year)',
];

export const eligibilityChecks = [
  'I am between 17 and 65 years of age.',
  'I weigh at least 50 kg.',
  'I have not donated blood in the last 56 days.',
  'I am feeling well today.',
  'I understand these answers will be reviewed for donation safety.',
];

export const donorTypeOptions = [
  { label: 'Individual', value: 'INDIVIDUAL' },
  { label: 'Hospital / Clinic', value: 'HOSPITAL_CLINIC' },
  { label: 'Company / Organization', value: 'COMPANY_ORGANIZATION' },
  { label: 'NGO', value: 'NGO' },
];

export const donationPurposeOptions = [
  { label: 'Urgent hospital request', value: 'URGENT_HOSPITAL_REQUEST' },
  { label: 'General donation offer', value: 'GENERAL_DONATION_OFFER' },
];

export const preferredDonationMethodOptions = [
  { label: 'Drop off', value: 'DROP_OFF' },
  { label: 'Pickup required', value: 'PICKUP_REQUIRED' },
];

export const paymentMethodOptions = [
  { label: 'Bank Transfer', value: 'BANK_TRANSFER' },
  { label: 'Online Banking', value: 'ONLINE_BANKING' },
  { label: 'Cash Deposit', value: 'CASH_DEPOSIT' },
  { label: 'Card Payment', value: 'CARD_PAYMENT' },
];

export const fundPaymentMethodConfig = {
  BANK_TRANSFER: {
    methodLabel: 'Bank transfer',
    referenceLabel: 'Transfer reference number',
    platformLabel: 'Sender bank name',
    branchLabel: 'Sender branch name',
    accountHolderLabel: 'Sender account holder name',
    proofLabel: 'Upload transfer proof',
    proofHint: 'Upload the transfer receipt or confirmation screenshot.',
    requiresBranch: true,
    requiresAccountHolder: true,
  },
  ONLINE_BANKING: {
    methodLabel: 'Online banking',
    referenceLabel: 'Online banking reference',
    platformLabel: 'Bank or payment platform',
    branchLabel: 'Branch name',
    accountHolderLabel: 'Account holder name',
    proofLabel: 'Upload payment confirmation',
    proofHint: 'Upload the payment confirmation or transaction screenshot.',
    requiresBranch: false,
    requiresAccountHolder: false,
  },
  CASH_DEPOSIT: {
    methodLabel: 'Cash deposit',
    referenceLabel: 'Deposit slip number',
    platformLabel: 'Bank name',
    branchLabel: 'Deposit branch name',
    accountHolderLabel: 'Depositor name',
    proofLabel: 'Upload deposit slip',
    proofHint: 'Upload the stamped cash deposit slip.',
    requiresBranch: true,
    requiresAccountHolder: true,
  },
  CARD_PAYMENT: {
    methodLabel: 'Card payment',
    referenceLabel: 'Payment confirmation code',
    platformLabel: 'Card processor or gateway',
    branchLabel: 'Branch name',
    accountHolderLabel: 'Card holder name',
    proofLabel: 'Upload payment confirmation',
    proofHint: 'Upload the successful payment confirmation screenshot.',
    requiresBranch: false,
    requiresAccountHolder: false,
  },
};

const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;
const nicPattern = /^(\d{9}[VvXx]|\d{12})$/;
const actionableRequestStatuses = ['PENDING', 'APPROVED', 'APPROVED_BLOOD', 'OPEN', 'IN_PROGRESS', 'PARTIAL', 'PARTIALLY_FULFILLED'];

function parseIsoDate(value) {
  const input = toTrimmedString(value);
  if (!isoDatePattern.test(input)) {
    return null;
  }

  const date = new Date(`${input}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function isFutureOrToday(value) {
  const date = parseIsoDate(value);
  if (!date) return false;
  return date >= startOfToday();
}

function isTodayOrPast(value) {
  const date = parseIsoDate(value);
  if (!date) return false;
  return date <= startOfToday();
}

export function isValidEmail(value) {
  return isSharedValidEmail(value);
}

export function isValidPhoneNumber(value) {
  return isValidLocalPhone(value);
}

export function isValidPostalCode(value) {
  return isSharedValidPostalCode(value, {
    required: false,
    minDigits: 5,
    maxDigits: 6,
  });
}

export function isValidNic(value) {
  if (!toTrimmedString(value)) return true;
  return nicPattern.test(toTrimmedString(value));
}

export function calculateAge(dob) {
  const date = parseIsoDate(dob);
  if (!date) return '';
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDiff = today.getMonth() - date.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate())) {
    age -= 1;
  }
  return age;
}

export function toggleSelection(values, value) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

export function validateBloodStep(step, form, confirmations = []) {
  const errors = {};

  if (step === 0) {
    if (!toTrimmedString(form.appointmentDate)) {
      errors.appointmentDate = 'Appointment date is required.';
    } else if (!parseIsoDate(form.appointmentDate)) {
      errors.appointmentDate = 'Use the date format YYYY-MM-DD.';
    } else if (!isFutureOrToday(form.appointmentDate)) {
      errors.appointmentDate = 'Choose today or a future date.';
    }
    if (!form.timeSlot) errors.timeSlot = 'Select a time slot.';
    if (!toTrimmedString(form.contactNumber)) {
      errors.contactNumber = 'Contact number is required.';
    } else if (!isValidPhoneNumber(form.contactNumber)) {
      errors.contactNumber = 'Enter a valid mobile number starting with 0.';
    }
  }

  if (step === 1) {
    if (toTrimmedString(form.fullName).length < 3) {
      errors.fullName = 'Enter your full name as shown on your ID.';
    }
    if (!toTrimmedString(form.nic)) {
      errors.nic = 'NIC is required for blood donation booking.';
    } else if (!isValidNic(form.nic)) {
      errors.nic = 'Enter a valid NIC number.';
    }
    if (!toTrimmedString(form.dob)) {
      errors.dob = 'Date of birth is required.';
    } else if (!parseIsoDate(form.dob)) {
      errors.dob = 'Use the date format YYYY-MM-DD.';
    } else if (calculateAge(form.dob) < 17) {
      errors.dob = 'You must be at least 17 years old.';
    } else if (calculateAge(form.dob) > 65) {
      errors.dob = 'Blood donation booking is limited to ages 17 to 65.';
    }
    if (!form.gender) errors.gender = 'Gender is required.';
    if (!toTrimmedString(form.weightKg)) {
      errors.weightKg = 'Weight is required.';
    } else if (!Number.isFinite(Number(form.weightKg))) {
      errors.weightKg = 'Enter weight in kilograms.';
    } else if (Number(form.weightKg || 0) < 50) {
      errors.weightKg = 'Weight must be at least 50 kg.';
    } else if (Number(form.weightKg || 0) > 250) {
      errors.weightKg = 'Enter a realistic body weight.';
    }
  }

  if (step === 3) {
    if (!confirmations.every(Boolean)) errors.confirmations = 'Complete every eligibility confirmation.';
    if (!form.eligibilityConfirmed) errors.eligibilityConfirmed = 'Final confirmation is required.';
  }

  return errors;
}

export function isUrgentRequest(request) {
  return Boolean(request?.isUrgent);
}

export function isActionableRequest(request) {
  if (!request) {
    return true;
  }

  const status = String(request.status || '').toUpperCase();
  const remainingUnits =
    String(request.kind || request.requestType || '').toUpperCase() === 'BLOOD'
      ? Number(request.openMatchUnits ?? request.remainingUnits ?? request.quantity ?? request.bloodUnits ?? 0)
      : Number(request.remainingUnits ?? request.quantity ?? request.bloodUnits ?? 0);

  if (String(request.kind || request.requestType || '').toUpperCase() === 'BLOOD') {
    return ['OPEN', 'PARTIAL'].includes(status) && remainingUnits > 0 && Boolean(request.publishedAt);
  }

  return actionableRequestStatuses.includes(status) && remainingUnits > 0;
}

export function getDonorRequestAction(request) {
  if (!request) {
    return {
      enabled: false,
      label: 'Action unavailable',
      reason: 'Open a request first to continue.',
    };
  }

  const type = String(request.kind || request.requestType || '').toUpperCase();

  if (!isActionableRequest(request)) {
    return {
      enabled: false,
      label: type === 'BLOOD' ? 'Booking unavailable' : 'Donation unavailable',
      reason:
        Number(
          type === 'BLOOD'
            ? request.openMatchUnits ?? request.remainingUnits ?? request.quantity ?? 0
            : request.remainingUnits ?? request.quantity ?? 0,
        ) <= 0
          ? 'This request is already fully covered.'
          : type === 'BLOOD'
            ? 'This blood request is not open for compatible donor booking right now.'
            : 'This request is not open for donor action yet.',
    };
  }

  const status = String(request.status || '').toUpperCase();

  return {
    enabled: true,
    label: type === 'BLOOD' ? 'Book blood donation' : 'Offer item donation',
    reason:
      status === 'PENDING'
        ? 'This request is open for donor response and may still be under active hospital review.'
        : '',
  };
}

export function getRequestKindLabel(request) {
  const type = String(request?.requestType || request?.kind || '').toUpperCase();
  if (type === 'BLOOD') return 'Blood request';
  if (type === 'ITEM') return 'Item request';
  return 'Request';
}

export function validateItemDonationForm(form, { linkedRequest = null } = {}) {
  const errors = {};

  if (toTrimmedString(form.fullName).length < 3) {
    errors.fullName = 'Enter the donor full name.';
  }
  if (!isValidEmail(form.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!isValidPhoneNumber(form.phoneNumber)) {
    errors.phoneNumber = 'Enter a valid mobile number starting with 0.';
  }
  if (toTrimmedString(form.address).length < 5) {
    errors.address = 'Enter a complete address.';
  }
  if (toTrimmedString(form.cityDistrict).length < 2) {
    errors.cityDistrict = 'Enter the city or district.';
  }
  if (!form.donorType) {
    errors.donorType = 'Select the donor type.';
  }
  if (!form.donationPurpose) {
    errors.donationPurpose = 'Choose how this donation should be handled.';
  }
  if (linkedRequest && !form.hospitalRequestId) {
    errors.hospitalRequestId = 'This donation must stay linked to the hospital request.';
  }
  if (!form.itemType) {
    errors.itemType = 'Choose whether you are donating supplies or equipment.';
  }
  if (!form.itemMasterId && toTrimmedString(form.itemName).length < 2) {
    errors.itemName = 'Select a standard item or enter the item name.';
  }
  if (!Number.isFinite(Number(form.quantity)) || Number(form.quantity) < 1) {
    errors.quantity = 'Enter a quantity of at least 1.';
  } else if (Number(form.quantity) > 10000) {
    errors.quantity = 'Enter a realistic quantity.';
  }
  if (!form.quantityUnit) {
    errors.quantityUnit = 'Choose the quantity unit.';
  }
  if (toTrimmedString(form.comments).length > 500) {
    errors.comments = 'Keep notes under 500 characters.';
  }
  if (form.preferredDonationMethod === 'PICKUP_REQUIRED') {
    if (toTrimmedString(form.pickupAddress).length < 5) {
      errors.pickupAddress = 'Enter the pickup address.';
    }
    if (!toTrimmedString(form.preferredDate)) {
      errors.preferredDate = 'Choose the preferred pickup date.';
    }
  }
  if (toTrimmedString(form.preferredDate) && !parseIsoDate(form.preferredDate)) {
    errors.preferredDate = 'Use the date format YYYY-MM-DD.';
  } else if (toTrimmedString(form.preferredDate) && !isFutureOrToday(form.preferredDate)) {
    errors.preferredDate = 'Choose today or a future date.';
  }
  if (
    form.preferredDonationMethod === 'PICKUP_REQUIRED' &&
    !toTrimmedString(form.preferredTime)
  ) {
    errors.preferredTime = 'Add a preferred pickup time.';
  }
  if (!form.safeForMedicalUse) {
    errors.safeForMedicalUse = 'Only safe medical-use items can be submitted.';
  }
  if (form.itemType === 'EQUIPMENT' && form.condition === 'NEEDS_SERVICE' && toTrimmedString(form.knownDefects).length < 5) {
    errors.knownDefects = 'Describe the service issue or known defects.';
  }
  if (toTrimmedString(form.knownDefects).length > 500) {
    errors.knownDefects = 'Keep the defects note under 500 characters.';
  }
  if (!form.declarationAccepted) {
    errors.declarationAccepted = 'You must confirm the donation details before submitting.';
  }

  return errors;
}

export function getFundPaymentConfig(method) {
  return fundPaymentMethodConfig[method] || fundPaymentMethodConfig.BANK_TRANSFER;
}

export function validateFundDonationForm(form) {
  const errors = {};
  const config = getFundPaymentConfig(form.paymentMethod);

  if (!Number.isFinite(Number(form.amount)) || Number(form.amount) < 100) {
    errors.amount = 'Enter a donation amount of at least LKR 100.';
  } else if (Number(form.amount) > 10000000) {
    errors.amount = 'Enter a realistic donation amount.';
  }
  if (!toTrimmedString(form.hospitalName)) {
    errors.hospitalName = 'Choose the hospital you are supporting.';
  }
  if (!form.paymentMethod) {
    errors.paymentMethod = 'Choose the payment method.';
  }
  if (toTrimmedString(form.paymentReference).length < 4) {
    errors.paymentReference = `Enter the ${config.referenceLabel.toLowerCase()}.`;
  }
  if (!toTrimmedString(form.paymentDate)) {
    errors.paymentDate = 'Payment date is required.';
  } else if (!parseIsoDate(form.paymentDate)) {
    errors.paymentDate = 'Use the date format YYYY-MM-DD.';
  } else if (!isTodayOrPast(form.paymentDate)) {
    errors.paymentDate = 'Payment date cannot be in the future.';
  }
  if (toTrimmedString(form.bankName).length < 2) {
    errors.bankName = `Enter the ${config.platformLabel.toLowerCase()}.`;
  }
  if (config.requiresBranch && toTrimmedString(form.branchName).length < 2) {
    errors.branchName = `Enter the ${config.branchLabel.toLowerCase()}.`;
  }
  if (config.requiresAccountHolder && toTrimmedString(form.accountHolderName).length < 3) {
    errors.accountHolderName = `Enter the ${config.accountHolderLabel.toLowerCase()}.`;
  }
  if (!toTrimmedString(form.paymentSlipUrl)) {
    errors.paymentSlipUrl = 'Upload the payment proof before submitting.';
  }
  if (toTrimmedString(form.remarks).length > 500) {
    errors.remarks = 'Keep the note under 500 characters.';
  }

  return errors;
}

export function validateDonorProfileForm(form) {
  const errors = {};

  if (toTrimmedString(form.fullName).length < 3) {
    errors.fullName = 'Enter your full name.';
  }
  if (!isValidPhoneNumber(form.phoneNumber)) {
    errors.phoneNumber = 'Enter a valid mobile number starting with 0.';
  }
  if (form.isBloodDonor && !toTrimmedString(form.bloodGroup)) {
    errors.bloodGroup = 'Select your blood group to stay available for blood donation.';
  }
  if (toTrimmedString(form.address) && toTrimmedString(form.address).length < 5) {
    errors.address = 'Enter a more complete address.';
  }
  if (toTrimmedString(form.city) && toTrimmedString(form.city).length < 2) {
    errors.city = 'Enter a valid city.';
  }
  if (toTrimmedString(form.state) && toTrimmedString(form.state).length < 2) {
    errors.state = 'Enter a valid state or province.';
  }
  if (!isValidPostalCode(form.pincode)) {
    errors.pincode = 'Postal code should be 5 or 6 digits.';
  }

  return errors;
}
