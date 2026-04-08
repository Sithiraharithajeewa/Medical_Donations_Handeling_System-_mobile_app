function toId(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value.toString === 'function') {
    return value.toString();
  }

  return null;
}

function serializeUser(user) {
  if (!user) {
    return null;
  }

  return {
    id: toId(user._id || user.id),
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phoneNumber: user.phoneNumber || '',
    bloodGroup: user.bloodGroup || '',
    address: user.address || '',
    city: user.city || '',
    state: user.state || '',
    pincode: user.pincode || '',
    isBloodDonor: Boolean(user.isBloodDonor),
    profileImageUrl: user.profileImageUrl || '',
    department: user.department || '',
    designation: user.designation || '',
    roles: user.roles || [],
    status: user.status || 'ACTIVE',
    enabled: (user.status || 'ACTIVE') === 'ACTIVE',
    hospitalId: toId(user.hospitalId),
    createdAt: user.createdAt || null,
    updatedAt: user.updatedAt || null,
  };
}

function serializeHospital(hospital) {
  if (!hospital) {
    return null;
  }

  return {
    id: toId(hospital._id || hospital.id),
    hospitalName: hospital.name,
    name: hospital.name,
    email: hospital.email || '',
    contactNumber: hospital.phoneNumber || '',
    phoneNumber: hospital.phoneNumber || '',
    address: hospital.address || '',
    city: hospital.city || '',
    status: hospital.status || 'ACTIVE',
    bankName: hospital.bankName || '',
    bocAccountName: hospital.accountName || '',
    bocAccountNumber: hospital.accountNumber || '',
    bocBranchName: hospital.branchName || '',
  };
}

function serializeRequest(request) {
  if (!request) {
    return null;
  }

  return {
    id: toId(request._id || request.id),
    requestType: request.requestType,
    hospitalId: toId(request.hospitalId),
    hospitalName: request.hospitalName || '',
    itemMasterId: toId(request.itemMasterId),
    itemName: request.itemName || '',
    itemCode: request.itemCode || '',
    itemCategory: request.itemCategory || '',
    requestTitle: request.requestTitle || '',
    requestCategory: request.requestCategory || '',
    preferredBrand: request.preferredBrand || '',
    authorizedPersonName: request.authorizedPersonName || '',
    authorizedPersonProfession: request.authorizedPersonProfession || '',
    authorizedPersonPhone: request.authorizedPersonPhone || '',
    quantity: request.quantity ?? 0,
    requestedAmount: request.quantity ?? 0,
    bloodUnits: request.bloodUnits ?? request.quantity ?? 0,
    remainingUnits: request.remainingUnits ?? request.quantity ?? 0,
    remainingAmount: request.remainingUnits ?? request.quantity ?? 0,
    fulfilledUnits: request.fulfilledUnits ?? 0,
    receivedAmount: request.fulfilledUnits ?? 0,
    matchedUnits: request.matchedUnits ?? 0,
    availableInInventory: request.availableInInventory ?? 0,
    openMatchUnits: Math.max((request.quantity ?? 0) - (request.fulfilledUnits ?? 0) - (request.matchedUnits ?? 0), 0),
    unit: request.unit || 'units',
    bloodGroup: request.bloodGroup || '',
    requestedBloodGroup: request.bloodGroup || '',
    priority: request.priority || 'MEDIUM',
    isUrgent: Boolean(request.isUrgent),
    isEmergency: Boolean(request.isUrgent),
    description: request.description || '',
    requiredDate: request.requiredDate || null,
    status: request.status || 'PENDING',
    fulfillmentStatus: request.fulfillmentStatus || '',
    remarks: request.remarks || '',
    notes: request.remarks || '',
    bankName: request.bankName || '',
    accountHolderName: request.accountHolderName || '',
    accountNumber: request.accountNumber || '',
    branchName: request.branchName || '',
    modificationMessage: request.modificationMessage || '',
    editableUntil: request.editableUntil || null,
    approvedAt: request.approvedAt || null,
    publishedAt: request.publishedAt || null,
    completedAt: request.completedAt || null,
    closedAt: request.closedAt || null,
    canEdit: Boolean(request.canEdit),
    canCancel: Boolean(request.canCancel),
    createdAt: request.createdAt || null,
    updatedAt: request.updatedAt || null,
  };
}

function serializeAppointment(appointment) {
  if (!appointment) {
    return null;
  }

  return {
    id: toId(appointment._id || appointment.id),
    donorId: toId(appointment.donorId),
    donorName: appointment.fullName || appointment.donorName || '',
    fullName: appointment.fullName || appointment.donorName || '',
    donorEmail: appointment.donorEmail || '',
    donorBloodGroup: appointment.donorBloodGroup || '',
    hospitalId: toId(appointment.hospitalId),
    hospitalName: appointment.hospitalName || '',
    hospitalRequestId: toId(appointment.hospitalRequestId),
    requestedBloodGroup: appointment.requestedBloodGroup || '',
    donationType: appointment.donationType || 'REGULAR',
    appointmentDate: appointment.appointmentDate || null,
    timeSlot: appointment.timeSlot || '',
    contactNumber: appointment.contactNumber || '',
    nic: appointment.nic || '',
    gender: appointment.gender || '',
    weightKg: appointment.weightKg || 0,
    status: appointment.status || 'PENDING',
    remarks: appointment.remarks || '',
    notes: appointment.remarks || '',
    rejectionReason: appointment.rejectionReason || '',
    plannedUnits: appointment.plannedUnits || 1,
    unitsCollected: appointment.unitsCollected || 0,
    bloodUnitsCollected: appointment.unitsCollected || 0,
    matchedAt: appointment.matchedAt || null,
    scheduledAt: appointment.scheduledAt || null,
    completedAt: appointment.completedAt || null,
    createdAt: appointment.createdAt || null,
    updatedAt: appointment.updatedAt || null,
  };
}

function serializeItemDonation(donation) {
  if (!donation) {
    return null;
  }

  return {
    id: toId(donation._id || donation.id),
    donorId: toId(donation.donorId),
    donorName: donation.donorName || '',
    donorEmail: donation.donorEmail || '',
    hospitalId: toId(donation.hospitalId),
    hospitalName: donation.hospitalName || '',
    assignedHospitalName: donation.assignedHospitalName || donation.hospitalName || '',
    hospitalRequestId: toId(donation.hospitalRequestId),
    donationPurpose: donation.donationPurpose || 'GENERAL_DONATION_OFFER',
    itemType: donation.itemType || 'SUPPLY',
    itemMasterId: toId(donation.itemMasterId),
    itemName: donation.itemName || '',
    itemCode: donation.itemCode || '',
    itemCategory: donation.itemCategory || '',
    brand: donation.brand || '',
    quantity: donation.quantity || 0,
    unit: donation.unit || 'units',
    preferredDonationMethod: donation.preferredDonationMethod || '',
    preferredDate: donation.preferredDate || null,
    preferredTime: donation.preferredTime || '',
    description: donation.description || '',
    remarks: donation.remarks || '',
    workflowStage: donation.workflowStage || donation.status || '',
    status: donation.status || 'PENDING',
    isEmergencyItem: Boolean(donation.isEmergencyItem),
    imageUrls: donation.imageUrls || [],
    documentUrls: donation.documentUrls || [],
    createdAt: donation.createdAt || null,
    updatedAt: donation.updatedAt || null,
  };
}

function serializeFundDonation(donation) {
  if (!donation) {
    return null;
  }

  const status = donation.status === 'PENDING' ? 'PENDING_VERIFICATION' : donation.status;

  return {
    id: toId(donation._id || donation.id),
    donorId: toId(donation.donorId),
    donorName: donation.donorName || '',
    donorEmail: donation.donorEmail || '',
    hospitalId: toId(donation.hospitalId),
    hospitalName: donation.hospitalName || '',
    hospitalRequestId: toId(donation.hospitalRequestId),
    requestTitle: donation.requestTitle || '',
    donationPurpose: donation.donationPurpose || 'GENERAL_SUPPORT',
    amount: donation.amount || 0,
    paymentMethod: donation.paymentMethod || '',
    transactionId: donation.transactionId || donation.paymentReference || '',
    paymentReference: donation.paymentReference || donation.transactionId || '',
    paymentDate: donation.paymentDate || null,
    bankName: donation.bankName || '',
    branchName: donation.branchName || '',
    accountHolderName: donation.accountHolderName || '',
    paymentSlipUrl: donation.paymentSlipUrl || '',
    remarks: donation.remarks || '',
    reviewNote: donation.reviewNote || '',
    status: status || 'PENDING_VERIFICATION',
    verifiedAt: donation.verifiedAt || null,
    rejectedAt: donation.rejectedAt || null,
    createdAt: donation.createdAt || null,
    updatedAt: donation.updatedAt || null,
  };
}

function serializeNotification(notification) {
  if (!notification) {
    return null;
  }

  return {
    id: toId(notification._id || notification.id),
    type: notification.type || 'info',
    message: notification.message || '',
    isRead: Boolean(notification.isRead),
    createdAt: notification.createdAt || null,
    updatedAt: notification.updatedAt || null,
  };
}

module.exports = {
  serializeUser,
  serializeHospital,
  serializeRequest,
  serializeAppointment,
  serializeItemDonation,
  serializeFundDonation,
  serializeNotification,
};
