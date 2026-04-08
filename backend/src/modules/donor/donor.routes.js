const express = require('express');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const usersService = require('../users/users.service');
const Request = require('../hospitalRequests/hospitalRequests.model');
const Hospital = require('../hospitals/hospitals.model');
const BloodAppointment = require('../bloodAppointments/bloodAppointments.model');
const ItemDonation = require('../itemDonations/itemDonations.model');
const FundDonation = require('../fundDonations/fundDonations.model');
const Notification = require('../notifications/notifications.model');
const ItemCatalog = require('../inventory/inventoryCatalog.model');
const {
  serializeUser,
  serializeRequest,
  serializeHospital,
  serializeAppointment,
  serializeItemDonation,
  serializeFundDonation,
  serializeNotification,
} = require('../../utils/serializers');
const { createNotification, safeNumber } = require('../../utils/portal-utils');
const {
  ensureDonorCanRespond,
  expireActiveRequests,
} = require('../hospitalRequests/requestWorkflow');
const {
  BLOOD_APPOINTMENT_STATUSES,
  BLOOD_REQUEST_STATUSES,
  ensureDonorCanRespondToBloodRequest,
  ensureNoDuplicateActiveApplication,
  getOpenMatchUnits,
  isBloodGroupCompatible,
  syncBloodRequestState,
  validateBloodAppointmentPayload,
} = require('../bloodAppointments/bloodWorkflow');
const {
  DONATION_STATUSES,
  ensureNoDuplicatePendingFundDonation,
  validateFundDonationInput,
} = require('../fundDonations/fundWorkflow');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.DONOR));

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    res.json(createApiResponse({
      message: 'Donor profile retrieved successfully',
      data: serializeUser(req.user),
    }));
  }),
);

router.put(
  '/profile',
  asyncHandler(async (req, res) => {
    const nextUser = await usersService.updateUserById(req.user._id, {
      fullName: req.body.fullName || req.user.fullName,
      phoneNumber: req.body.phoneNumber || '',
      bloodGroup: req.body.bloodGroup || null,
      address: req.body.address || '',
      city: req.body.city || '',
      state: req.body.state || '',
      pincode: req.body.pincode || '',
      profileImageUrl: req.body.profileImageUrl || req.user.profileImageUrl || '',
      isBloodDonor:
        typeof req.body.isBloodDonor === 'boolean'
          ? req.body.isBloodDonor
          : req.user.isBloodDonor,
    });

    res.json(createApiResponse({
      message: 'Donor profile updated successfully',
      data: serializeUser(nextUser),
    }));
  }),
);

router.put(
  '/profile/password',
  asyncHandler(async (_req, res) => {
    res.json(createApiResponse({
      message: 'Password change can be added here when the mobile policy is finalized.',
      data: null,
    }));
  }),
);

router.get(
  '/stats/overview',
  asyncHandler(async (req, res) => {
    const [totalBlood, totalItems, totalFunds] = await Promise.all([
      BloodAppointment.countDocuments({ donorId: req.user._id, status: 'COMPLETED' }),
      ItemDonation.countDocuments({ donorId: req.user._id }),
      FundDonation.countDocuments({ donorId: req.user._id }),
    ]);

    res.json(createApiResponse({
      message: 'Stats retrieved',
      data: { totalBlood, totalItems, totalFunds },
    }));
  }),
);

router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    await expireActiveRequests(Request);
    const requests = await Request.find({
      status: {
        $in: [
          'APPROVED',
          'PENDING',
          'OPEN',
          'IN_PROGRESS',
          'PARTIAL',
          'PARTIALLY_FULFILLED',
          BLOOD_REQUEST_STATUSES.APPROVED_BLOOD,
        ],
      },
    })
      .sort({ isUrgent: -1, createdAt: -1 })
      .lean();

    const donorBloodGroup = String(req.user.bloodGroup || '').toUpperCase();
    const donorRequests = requests.filter((request) => {
      if (String(request.requestType || '').toUpperCase() !== 'BLOOD') {
        return true;
      }

      if (!req.user.isBloodDonor || !donorBloodGroup) {
        return false;
      }

      if (!request.publishedAt) {
        return false;
      }

      if (!['OPEN', 'PARTIAL'].includes(String(request.status || '').toUpperCase())) {
        return false;
      }

      if (!isBloodGroupCompatible(donorBloodGroup, request.bloodGroup)) {
        return false;
      }

      return getOpenMatchUnits(request) > 0;
    });

    res.json(createApiResponse({
      message: 'Matching requests retrieved successfully',
      data: donorRequests.map(serializeRequest),
    }));
  }),
);

router.get(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    await expireActiveRequests(Request);
    const request = await Request.findById(req.params.id).lean();

    if (!request) {
      const error = new Error('Request not found.');
      error.statusCode = 404;
      throw error;
    }

    res.json(createApiResponse({
      message: 'Request details retrieved successfully',
      data: serializeRequest(request),
    }));
  }),
);

router.get(
  '/hospitals/active',
  asyncHandler(async (_req, res) => {
    const hospitals = await Hospital.find({ status: 'ACTIVE' }).sort({ name: 1 }).lean();
    res.json(createApiResponse({
      message: 'Hospitals retrieved',
      data: hospitals.map(serializeHospital),
    }));
  }),
);

router.get(
  '/item-master',
  asyncHandler(async (_req, res) => {
    const items = await ItemCatalog.find({ active: true }).sort({ itemName: 1 }).lean();
    res.json(createApiResponse({
      message: 'Standardized item options retrieved successfully',
      data: items.map((item) => ({
        id: item._id.toString(),
        itemName: item.itemName,
        itemCode: item.itemCode,
        category: item.category,
        unit: item.unit,
      })),
    }));
  }),
);

router.get(
  '/appointments/book-info',
  asyncHandler(async (req, res) => {
    const request = req.query.requestId
      ? await Request.findById(req.query.requestId).lean()
      : null;
    const isBloodRequest = String(request?.requestType || '').toUpperCase() === 'BLOOD';
    const compatibility =
      isBloodRequest && req.user.bloodGroup
        ? isBloodGroupCompatible(req.user.bloodGroup, request.bloodGroup)
        : null;
    let canRespond = true;
    let blockingReason = '';

    if (isBloodRequest) {
      try {
        ensureDonorCanRespondToBloodRequest(request, req.user);
        await ensureNoDuplicateActiveApplication(BloodAppointment, req.user._id, request._id);
      } catch (error) {
        canRespond = false;
        blockingReason = error.message || 'This blood request is not open for donor response.';
      }
    }

    res.json(createApiResponse({
      message: 'Booking pre-fill data retrieved',
      data: {
        donor: serializeUser(req.user),
        request: request ? serializeRequest(request) : null,
        emergencyRequest: request ? serializeRequest(request) : null,
        bloodEligibility: {
          hasBloodGroup: Boolean(req.user.bloodGroup),
          isBloodDonor: Boolean(req.user.isBloodDonor),
          compatible: compatibility,
          openUnits: isBloodRequest ? getOpenMatchUnits(request) : null,
          canRespond,
          reason: blockingReason,
        },
      },
    }));
  }),
);

router.post(
  '/appointments',
  asyncHandler(async (req, res) => {
    const linkedRequest = req.body.hospitalRequestId
      ? await Request.findById(req.body.hospitalRequestId)
      : null;
    if (linkedRequest) {
      ensureDonorCanRespondToBloodRequest(linkedRequest, req.user);
      await ensureNoDuplicateActiveApplication(BloodAppointment, req.user._id, linkedRequest._id);
    }
    const hospital = linkedRequest?.hospitalId
      ? await Hospital.findById(linkedRequest.hospitalId).lean()
      : null;
    const validated = validateBloodAppointmentPayload(req.body, req.user, linkedRequest);

    const appointment = await BloodAppointment.create({
      donorId: req.user._id,
      donorName: validated.fullName,
      donorEmail: req.user.email,
      donorBloodGroup: validated.donorBloodGroup,
      hospitalId: hospital?._id || null,
      hospitalName: hospital?.name || linkedRequest?.hospitalName || '',
      hospitalRequestId: linkedRequest?._id || null,
      requestedBloodGroup: linkedRequest?.bloodGroup || '',
      donationType: req.body.donationType || (linkedRequest ? 'EMERGENCY' : 'REGULAR'),
      appointmentDate: validated.appointmentDate,
      timeSlot: validated.timeSlot,
      contactNumber: validated.contactNumber,
      fullName: validated.fullName,
      nic: validated.nic,
      dob: validated.dob,
      gender: validated.gender,
      weightKg: validated.weightKg,
      recentActivities: validated.recentActivities,
      currentHealth: validated.currentHealth,
      infectiousHistory: validated.infectiousHistory,
      eligibilityConfirmed: validated.eligibilityConfirmed,
      plannedUnits: 1,
      status: BLOOD_APPOINTMENT_STATUSES.APPLIED,
      remarks: '',
    });

    if (linkedRequest) {
      await syncBloodRequestState(Request, BloodAppointment, linkedRequest._id);
    }

    if (hospital) {
      await createNotification({
        userId: req.user._id,
        type: 'appointment',
        message: `Your blood donation response for ${hospital.name} is now waiting for blood manager review.`,
      });
    }

    res.status(201).json(createApiResponse({
      message: 'Blood response submitted successfully.',
      data: serializeAppointment(appointment),
    }));
  }),
);

router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const appointments = await BloodAppointment.find({ donorId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Appointments retrieved',
      data: appointments.map(serializeAppointment),
    }));
  }),
);

router.post(
  '/donations/item',
  asyncHandler(async (req, res) => {
    const selectedHospital = req.body.preferredHospitalId
      ? await Hospital.findById(req.body.preferredHospitalId).lean()
      : null;
    const linkedRequest = req.body.hospitalRequestId
      ? await Request.findById(req.body.hospitalRequestId).lean()
      : null;
    if (linkedRequest) {
      ensureDonorCanRespond(linkedRequest);
    }
    const hospital = selectedHospital ||
      (linkedRequest?.hospitalId ? await Hospital.findById(linkedRequest.hospitalId).lean() : null);

    const primarySupply = Array.isArray(req.body.medicalSupplies) ? req.body.medicalSupplies[0] : null;
    const primaryEquipment = Array.isArray(req.body.medicalEquipment) ? req.body.medicalEquipment[0] : null;
    const selectedItem = primarySupply || primaryEquipment || {};

    const donation = await ItemDonation.create({
      donorId: req.user._id,
      donorName: req.body.fullName || req.user.fullName,
      donorEmail: req.body.email || req.user.email,
      hospitalId: hospital?._id || null,
      hospitalName: hospital?.name || linkedRequest?.hospitalName || '',
      assignedHospitalName: hospital?.name || linkedRequest?.hospitalName || '',
      hospitalRequestId: linkedRequest?._id || null,
      donationPurpose: req.body.donationPurpose || 'GENERAL_DONATION_OFFER',
      itemType: req.body.donateMedicalEquipment ? 'EQUIPMENT' : 'SUPPLY',
      itemMasterId: selectedItem.itemMasterId || null,
      itemName: selectedItem.itemName || selectedItem.equipmentName || req.body.itemName || 'Medical item',
      itemCode: selectedItem.itemCode || '',
      itemCategory: selectedItem.category || 'Medical Supplies',
      brand: selectedItem.brand || '',
      quantity: safeNumber(selectedItem.quantity, 1),
      unit: selectedItem.quantityUnit || selectedItem.unit || 'units',
      preferredDonationMethod: req.body.preferredDonationMethod || '',
      pickupAddress: req.body.pickupAddress || '',
      preferredDate: req.body.preferredDate || '',
      preferredTime: req.body.preferredTime || '',
      safeForMedicalUse: Boolean(req.body.safeForMedicalUse),
      unusedItems: Boolean(req.body.unusedItems),
      knownDefects: req.body.knownDefects || '',
      imageUrls: req.body.imageUrls || [],
      documentUrls: req.body.documentUrls || [],
      declarationAccepted: Boolean(req.body.declarationAccepted),
      description: selectedItem.comments || req.body.comments || '',
      remarks: selectedItem.comments || '',
      workflowStage: 'PENDING_REVIEW',
      status: 'PENDING',
      isEmergencyItem: Boolean(linkedRequest?.isUrgent),
    });

    await createNotification({
      userId: req.user._id,
      type: 'item',
      message: `Your item donation "${donation.itemName}" was submitted and is waiting for review.`,
    });

    res.status(201).json(createApiResponse({
      message: 'Item donation submitted successfully.',
      data: serializeItemDonation(donation),
    }));
  }),
);

router.get(
  '/donations/item/history',
  asyncHandler(async (req, res) => {
    const donations = await ItemDonation.find({ donorId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Item donations retrieved successfully',
      data: donations.map(serializeItemDonation),
    }));
  }),
);

router.get(
  '/donations/item/urgent-requests',
  asyncHandler(async (_req, res) => {
    await expireActiveRequests(Request);
    const requests = await Request.find({ requestType: 'ITEM', isUrgent: true, status: { $in: ['PENDING', 'APPROVED', 'OPEN', 'PARTIAL'] } }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Urgent item requests retrieved successfully',
      data: requests.map(serializeRequest),
    }));
  }),
);

router.post(
  '/donations/fund',
  asyncHandler(async (req, res) => {
    const validated = validateFundDonationInput(req.body);
    const hospital = await Hospital.findOne({ name: validated.hospitalName, status: 'ACTIVE' }).lean();

    if (!hospital) {
      const error = new Error('Selected hospital could not be found.');
      error.statusCode = 404;
      throw error;
    }

    await ensureNoDuplicatePendingFundDonation(
      FundDonation,
      req.user._id,
      validated.paymentReference,
    );

    const donation = await FundDonation.create({
      donorId: req.user._id,
      donorName: req.user.fullName,
      donorEmail: req.user.email,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      donationPurpose: validated.donationPurpose,
      amount: validated.amount,
      paymentMethod: validated.paymentMethodLabel,
      paymentReference: validated.paymentReference,
      transactionId: validated.paymentReference,
      paymentDate: validated.paymentDate,
      bankName: validated.bankName,
      branchName: validated.branchName,
      accountHolderName: validated.accountHolderName,
      paymentSlipUrl: validated.paymentSlipUrl,
      remarks: validated.remarks,
      reviewNote: '',
      status: DONATION_STATUSES.PENDING_VERIFICATION,
    });

    await createNotification({
      userId: req.user._id,
      type: 'fund',
      message: `Your fund donation of ${donation.amount} to ${hospital.name} is waiting for verification.`,
    });

    res.status(201).json(createApiResponse({
      message: 'Fund donation created successfully',
      data: serializeFundDonation(donation),
    }));
  }),
);

router.get(
  '/donations/fund/history',
  asyncHandler(async (req, res) => {
    const donations = await FundDonation.find({ donorId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Donation history retrieved successfully',
      data: donations.map(serializeFundDonation),
    }));
  }),
);

router.get(
  '/donations/blood/history',
  asyncHandler(async (req, res) => {
    const donations = await BloodAppointment.find({ donorId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Blood donation bookings retrieved successfully',
      data: donations.map(serializeAppointment),
    }));
  }),
);

router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Notifications retrieved',
      data: notifications.map(serializeNotification),
    }));
  }),
);

router.patch(
  '/notifications/:id/read',
  asyncHandler(async (req, res) => {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true },
    );

    res.json(createApiResponse({
      message: 'Notification marked as read',
      data: null,
    }));
  }),
);

router.get(
  '/my-donations',
  asyncHandler(async (req, res) => {
    const [blood, items, funds] = await Promise.all([
      BloodAppointment.find({ donorId: req.user._id }).lean(),
      ItemDonation.find({ donorId: req.user._id }).lean(),
      FundDonation.find({ donorId: req.user._id }).lean(),
    ]);

    const combined = [
      ...blood.map(serializeAppointment),
      ...items.map(serializeItemDonation),
      ...funds.map(serializeFundDonation),
    ];

    res.json(createApiResponse({
      message: 'Donation history retrieved successfully',
      data: combined,
    }));
  }),
);

module.exports = router;
