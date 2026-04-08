const express = require('express');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const Hospital = require('../hospitals/hospitals.model');
const Request = require('../hospitalRequests/hospitalRequests.model');
const FundDonation = require('../fundDonations/fundDonations.model');
const BloodAppointment = require('../bloodAppointments/bloodAppointments.model');
const ItemCatalog = require('../inventory/inventoryCatalog.model');
const {
  serializeHospital,
  serializeRequest,
  serializeFundDonation,
  serializeAppointment,
} = require('../../utils/serializers');
const { createNotification, getHospitalForUser, safeNumber } = require('../../utils/portal-utils');
const {
  buildUpdatedRequestFields,
  canHospitalCancelRequest,
  canHospitalEditRequest,
  ensureHospitalCanCancel,
  ensureHospitalCanEdit,
  expireActiveRequests,
  getEditableUntil,
  validateHospitalRequestInput,
} = require('../hospitalRequests/requestWorkflow');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.HOSPITAL_USER));

router.get(
  '/my-hospital',
  asyncHandler(async (req, res) => {
    const hospital = await getHospitalForUser(req.user);

    res.json(createApiResponse({
      message: 'Hospital retrieved successfully',
      data: {
        ...serializeHospital(hospital),
        userName: req.user.fullName,
        userEmail: req.user.email,
      },
    }));
  }),
);

router.get(
  '/requests/my',
  asyncHandler(async (req, res) => {
    await expireActiveRequests(Request);
    const requests = await Request.find({ hospitalId: req.user.hospitalId }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Hospital requests retrieved successfully',
      data: requests.map((request) =>
        serializeRequest({
          ...request,
          canEdit: canHospitalEditRequest(request),
          canCancel: canHospitalCancelRequest(request),
        })),
    }));
  }),
);

router.get(
  '/requests/detail/:id',
  asyncHandler(async (req, res) => {
    await expireActiveRequests(Request);
    const request = await Request.findOne({ _id: req.params.id, hospitalId: req.user.hospitalId }).lean();

    if (!request) {
      const error = new Error('Request not found.');
      error.statusCode = 404;
      throw error;
    }

    res.json(createApiResponse({
      message: 'Hospital request retrieved successfully',
      data: serializeRequest({
        ...request,
        canEdit: canHospitalEditRequest(request),
        canCancel: canHospitalCancelRequest(request),
      }),
    }));
  }),
);

router.get(
  '/requests/urgent',
  asyncHandler(async (req, res) => {
    await expireActiveRequests(Request);
    const requests = await Request.find({ hospitalId: req.user.hospitalId, isUrgent: true }).sort({ createdAt: -1 }).lean();
    res.json(createApiResponse({
      message: 'Urgent hospital requests retrieved successfully',
      data: requests.map((request) =>
        serializeRequest({
          ...request,
          canEdit: canHospitalEditRequest(request),
          canCancel: canHospitalCancelRequest(request),
        })),
    }));
  }),
);

router.get(
  '/funds/received',
  asyncHandler(async (req, res) => {
    const funds = await FundDonation.find({
      hospitalId: req.user.hospitalId,
      status: 'VERIFIED',
    }).sort({ createdAt: -1 }).lean();

    res.json(createApiResponse({
      message: 'Received funds retrieved successfully',
      data: funds.map(serializeFundDonation),
    }));
  }),
);

router.get(
  '/item-master',
  asyncHandler(async (_req, res) => {
    const items = await ItemCatalog.find({ active: true }).sort({ itemName: 1 }).lean();
    res.json(createApiResponse({
      message: 'Item catalog retrieved successfully',
      data: items.map((item) => ({
        id: item._id.toString(),
        itemName: item.itemName,
        name: item.itemName,
        itemCode: item.itemCode,
        code: item.itemCode,
        category: item.category,
        unit: item.unit,
      })),
    }));
  }),
);

router.get(
  '/item-master/:itemMasterId/brands',
  asyncHandler(async (req, res) => {
    const item = await ItemCatalog.findById(req.params.itemMasterId).lean();
    res.json(createApiResponse({
      message: 'Item brands retrieved successfully',
      data: item?.brands || [],
    }));
  }),
);

router.post(
  '/requests',
  asyncHandler(async (req, res) => {
    const hospital = await Hospital.findById(req.user.hospitalId).lean();
    const item = req.body.itemMasterId ? await ItemCatalog.findById(req.body.itemMasterId).lean() : null;
    const nextRequest = validateHospitalRequestInput(req.body, item);
    const request = await Request.create({
      requestType: nextRequest.requestType,
      hospitalId: req.user.hospitalId,
      hospitalName: hospital?.name || 'Hospital',
      createdByUserId: req.user._id,
      itemMasterId: nextRequest.itemMasterId,
      itemName: nextRequest.itemName || '',
      itemCode: nextRequest.itemCode || '',
      itemCategory: nextRequest.itemCategory || '',
      preferredBrand: nextRequest.preferredBrand || '',
      authorizedPersonName: nextRequest.authorizedPersonName || req.user.fullName,
      authorizedPersonProfession: nextRequest.authorizedPersonProfession || '',
      authorizedPersonPhone: nextRequest.authorizedPersonPhone || req.user.phoneNumber || '',
      quantity: safeNumber(nextRequest.quantity, 1),
      unit: nextRequest.unit || item?.unit || 'units',
      bloodGroup: nextRequest.bloodGroup || '',
      priority: nextRequest.priority || 'MEDIUM',
      isUrgent: Boolean(nextRequest.isUrgent),
      description: nextRequest.description || '',
      requiredDate: nextRequest.requiredDate,
      status: 'PENDING',
      fulfilledUnits: 0,
      remainingUnits: safeNumber(nextRequest.quantity, 1),
      availableInInventory: 0,
      fulfillmentStatus: 'AWAITING_REVIEW',
      remarks: nextRequest.description || '',
      modificationMessage: 'Created from the mobile hospital wizard.',
      editableUntil: getEditableUntil(),
    });

    await createNotification({
      userId: req.user._id,
      type: 'request',
      message: `Your ${request.requestType.toLowerCase()} request is now waiting for manager review.`,
    });

    res.status(201).json(createApiResponse({
      message: 'Hospital request created successfully',
      data: serializeRequest(request),
    }));
  }),
);

router.put(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const existingRequest = await Request.findOne({ _id: req.params.id, hospitalId: req.user.hospitalId });
    const update = buildUpdatedRequestFields(req.body, existingRequest);
    Object.assign(existingRequest, update);
    await existingRequest.save();

    res.json(createApiResponse({
      message: 'Hospital request updated successfully',
      data: serializeRequest({
        ...existingRequest.toObject(),
        canEdit: canHospitalEditRequest(existingRequest),
        canCancel: canHospitalCancelRequest(existingRequest),
      }),
    }));
  }),
);

router.put(
  '/requests/:id/cancel',
  asyncHandler(async (req, res) => {
    const request = await Request.findOne({ _id: req.params.id, hospitalId: req.user.hospitalId });
    ensureHospitalCanCancel(request);

    request.status = 'CANCELLED';
    request.fulfillmentStatus = 'CANCELLED';
    request.remarks = req.body.remarks || '';
    request.modificationMessage = 'Cancelled from mobile hospital flow.';
    request.closedAt = new Date();
    await request.save();

    res.json(createApiResponse({
      message: 'Hospital request cancelled successfully',
      data: serializeRequest({
        ...request.toObject(),
        canEdit: false,
        canCancel: false,
      }),
    }));
  }),
);

router.patch(
  '/requests/:id/remarks',
  asyncHandler(async (req, res) => {
    const request = await Request.findOneAndUpdate(
      { _id: req.params.id, hospitalId: req.user.hospitalId },
      {
        remarks: req.body.remarks || '',
        modificationMessage: 'Remarks updated from mobile hospital flow.',
      },
      { new: true },
    ).lean();

    res.json(createApiResponse({
      message: 'Hospital request remarks updated successfully',
      data: serializeRequest({
        ...request,
        canEdit: canHospitalEditRequest(request),
        canCancel: canHospitalCancelRequest(request),
      }),
    }));
  }),
);

router.get(
  '/bookings/upcoming',
  asyncHandler(async (req, res) => {
    const bookings = await BloodAppointment.find({
      hospitalId: req.user.hospitalId,
      status: { $in: ['MATCHED', 'SCHEDULED'] },
    }).sort({ appointmentDate: 1 }).lean();

    res.json(createApiResponse({
      message: 'Upcoming bookings retrieved successfully',
      data: bookings.map(serializeAppointment),
    }));
  }),
);

module.exports = router;
