const express = require('express');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const Request = require('../hospitalRequests/hospitalRequests.model');
const ItemDonation = require('../itemDonations/itemDonations.model');
const InventoryStock = require('../inventory/inventoryStock.model');
const User = require('../users/users.model');
const {
  serializeRequest,
  serializeItemDonation,
} = require('../../utils/serializers');
const {
  ITEM_REQUEST_STATUSES,
  applyFulfillmentProgress,
  createHttpError,
  ensureManagerCanFulfill,
  ensureManagerCanReview,
  expireActiveRequests,
  safeNumber,
} = require('../hospitalRequests/requestWorkflow');
const { createNotification } = require('../../utils/portal-utils');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.ITEM_MANAGER));

async function getInventoryMatchesForRequest(request) {
  const query = {
    active: true,
    quantityAvailable: { $gt: 0 },
  };

  if (request.itemMasterId) {
    query.itemMasterId = request.itemMasterId;
  } else if (request.itemCode) {
    query.itemCode = request.itemCode;
  } else {
    query.itemName = request.itemName;
  }

  const matches = await InventoryStock.find(query).sort({
    quantityAvailable: -1,
    updatedAt: -1,
  });

  if (!request.preferredBrand) {
    return matches;
  }

  const preferredBrand = String(request.preferredBrand).toLowerCase();
  return matches.sort((left, right) => {
    const leftPreferred = String(left.brand || '').toLowerCase() === preferredBrand ? 1 : 0;
    const rightPreferred = String(right.brand || '').toLowerCase() === preferredBrand ? 1 : 0;
    return rightPreferred - leftPreferred;
  });
}

function serializeInventoryMatch(stock) {
  return {
    id: stock._id.toString(),
    itemName: stock.itemName,
    itemCode: stock.itemCode,
    brand: stock.brand,
    availableQuantity: stock.quantityAvailable,
    unit: stock.unit,
    hospitalName: stock.locationLabel,
  };
}

async function mergeIntoInventory({
  itemMasterId = null,
  itemName,
  itemCode = '',
  itemCategory = 'Medical Supplies',
  brand = '',
  unit = 'Unit',
  quantity = 0,
  sourceType = 'DONOR_DONATION',
}) {
  const amount = safeNumber(quantity, 0);
  if (amount <= 0) {
    return null;
  }

  return InventoryStock.findOneAndUpdate(
    {
      itemMasterId: itemMasterId || null,
      itemCode: itemCode || '',
      brand: brand || '',
      unit: unit || 'Unit',
      locationLabel: 'Central Inventory',
    },
    {
      $setOnInsert: {
        itemMasterId: itemMasterId || null,
        itemName,
        itemCode,
        itemCategory,
        brand,
        unit,
        lowStockThreshold: 5,
        sourceType,
        locationLabel: 'Central Inventory',
        active: true,
      },
      $inc: {
        quantityAvailable: amount,
      },
      $set: {
        itemName,
        itemCategory,
        active: true,
      },
    },
    { new: true, upsert: true },
  );
}

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    await expireActiveRequests(Request);
    const [pendingRequests, pendingItemDonations, activeItemDonations] = await Promise.all([
      Request.countDocuments({ requestType: 'ITEM', status: 'PENDING' }),
      ItemDonation.countDocuments({ status: 'PENDING' }),
      ItemDonation.countDocuments({ status: { $in: ['APPROVED', 'RECEIVED'] } }),
    ]);

    res.json(createApiResponse({
      message: 'Item manager stats retrieved',
      data: { pendingRequests, pendingItemDonations, activeItemDonations },
    }));
  }),
);

router.get('/requests', asyncHandler(async (_req, res) => {
  await expireActiveRequests(Request);
  const requests = await Request.find({ requestType: 'ITEM', status: ITEM_REQUEST_STATUSES.PENDING }).sort({ isUrgent: -1, priority: 1, createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Pending requests retrieved', data: requests.map(serializeRequest) }));
}));

router.get('/requests/detail/:id', asyncHandler(async (req, res) => {
  await expireActiveRequests(Request);
  const request = await Request.findById(req.params.id).lean();
  if (!request) {
    throw createHttpError('Request not found.', 404);
  }
  res.json(createApiResponse({ message: 'Request detail retrieved', data: serializeRequest(request) }));
}));

router.put('/requests/:id/approve', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureManagerCanReview(request);
  const inventoryMatches = await getInventoryMatchesForRequest(request);
  const totalInventory = inventoryMatches.reduce((sum, stock) => sum + safeNumber(stock.quantityAvailable, 0), 0);

  request.status = ITEM_REQUEST_STATUSES.OPEN;
  request.fulfillmentStatus = 'OPEN_FOR_DONORS';
  request.availableInInventory = totalInventory;
  request.approvedAt = new Date();
  request.publishedAt = new Date();
  request.remarks = req.body.remarks || '';
  request.modificationMessage = 'Approved by item manager and opened for fulfillment.';
  await request.save();

  const hospitalUser = await User.findOne({ hospitalId: request.hospitalId, roles: ROLES.HOSPITAL_USER }).lean();
  if (hospitalUser) {
    await createNotification({
      userId: hospitalUser._id,
      type: 'request',
      message: `${request.itemName || 'Your item request'} is approved and open for fulfillment.`,
    });
  }

  res.json(createApiResponse({ message: 'Request approved', data: serializeRequest(request.toObject()) }));
}));

router.put('/requests/:id/reject', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureManagerCanReview(request);
  const remarks = String(req.body.remarks || '').trim();
  if (remarks.length < 5) {
    throw createHttpError('Provide a short rejection reason for the hospital.', 400);
  }

  request.status = ITEM_REQUEST_STATUSES.REJECTED;
  request.fulfillmentStatus = ITEM_REQUEST_STATUSES.REJECTED;
  request.remarks = remarks;
  request.modificationMessage = 'Rejected by item manager.';
  request.closedAt = new Date();
  await request.save();

  const hospitalUser = await User.findOne({ hospitalId: request.hospitalId, roles: ROLES.HOSPITAL_USER }).lean();
  if (hospitalUser) {
    await createNotification({
      userId: hospitalUser._id,
      type: 'request',
      message: `${request.itemName || 'Your item request'} was rejected. Open the request detail to review the manager note.`,
    });
  }

  res.json(createApiResponse({ message: 'Request rejected', data: serializeRequest(request.toObject()) }));
}));

router.get('/requests/fulfillment/active', asyncHandler(async (_req, res) => {
  await expireActiveRequests(Request);
  const requests = await Request.find({ requestType: 'ITEM', status: { $in: ['APPROVED', 'OPEN', 'IN_PROGRESS', 'PARTIAL', 'PARTIALLY_FULFILLED'] } }).sort({ isUrgent: -1, requiredDate: 1, updatedAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Active fulfillment requests retrieved', data: requests.map(serializeRequest) }));
}));

router.get('/requests/fulfillment/history', asyncHandler(async (_req, res) => {
  await expireActiveRequests(Request);
  const requests = await Request.find({ requestType: 'ITEM', status: { $in: ['COMPLETED', 'REJECTED', 'CANCELLED', 'EXPIRED'] } }).sort({ updatedAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Completed fulfillment requests retrieved', data: requests.map(serializeRequest) }));
}));

router.get('/requests/:id/matching-inventory', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id).lean();
  const matches = request ? await getInventoryMatchesForRequest(request) : [];
  res.json(createApiResponse({ message: 'Matching inventory retrieved', data: matches.map(serializeInventoryMatch) }));
}));

router.put('/requests/:id/fulfill-from-inventory', asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  ensureManagerCanFulfill(request);

  const quantity = safeNumber(req.body.quantity || req.body.units, 0);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createHttpError('Enter a fulfillment quantity greater than 0.', 400);
  }

  const matches = await getInventoryMatchesForRequest(request);
  const totalAvailable = matches.reduce((sum, stock) => sum + safeNumber(stock.quantityAvailable, 0), 0);
  if (quantity > totalAvailable) {
    throw createHttpError(`Only ${totalAvailable} units are currently available in inventory.`, 409);
  }

  let remainingToDeduct = quantity;
  for (const stock of matches) {
    if (remainingToDeduct <= 0) {
      break;
    }

    const available = safeNumber(stock.quantityAvailable, 0);
    const deduction = Math.min(available, remainingToDeduct);
    if (deduction <= 0) {
      // eslint-disable-next-line no-continue
      continue;
    }

    stock.quantityAvailable = available - deduction;
    await stock.save();
    remainingToDeduct -= deduction;
  }

  applyFulfillmentProgress(request, quantity);
  const remainingInventory = Math.max(totalAvailable - quantity, 0);
  request.availableInInventory = remainingInventory;
  request.modificationMessage =
    request.status === ITEM_REQUEST_STATUSES.COMPLETED
      ? 'Completed from available inventory.'
      : 'Partially fulfilled from inventory.';
  await request.save();

  const hospitalUser = await User.findOne({ hospitalId: request.hospitalId, roles: ROLES.HOSPITAL_USER }).lean();
  if (hospitalUser) {
    await createNotification({
      userId: hospitalUser._id,
      type: 'request',
      message:
        request.status === ITEM_REQUEST_STATUSES.COMPLETED
          ? `${request.itemName || 'Your item request'} is fully fulfilled.`
          : `${request.itemName || 'Your item request'} is partially fulfilled. Remaining quantity: ${request.remainingUnits}.`,
    });
  }

  res.json(createApiResponse({ message: 'Inventory fulfillment recorded', data: serializeRequest(request.toObject()) }));
}));

router.get('/item-donations/pending', asyncHandler(async (_req, res) => {
  const donations = await ItemDonation.find({ status: 'PENDING' }).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Pending item donations retrieved', data: donations.map(serializeItemDonation) }));
}));

router.get('/item-donations/active', asyncHandler(async (_req, res) => {
  const donations = await ItemDonation.find({ status: { $in: ['APPROVED', 'RECEIVED'] } }).sort({ updatedAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Active item donations retrieved', data: donations.map(serializeItemDonation) }));
}));

router.get('/item-donations/completed', asyncHandler(async (_req, res) => {
  const donations = await ItemDonation.find({ status: 'COMPLETED' }).sort({ updatedAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Completed item donations retrieved', data: donations.map(serializeItemDonation) }));
}));

router.get('/item-donations/detail/:id', asyncHandler(async (req, res) => {
  const donation = await ItemDonation.findById(req.params.id).lean();
  if (!donation) {
    throw createHttpError('Donation not found.', 404);
  }
  res.json(createApiResponse({ message: 'Item donation detail retrieved', data: serializeItemDonation(donation) }));
}));

router.put('/item-donations/:id/approve', asyncHandler(async (req, res) => {
  const donation = await ItemDonation.findById(req.params.id);
  if (!donation) {
    throw createHttpError('Donation not found.', 404);
  }
  if (donation.status !== 'PENDING') {
    throw createHttpError('Only pending donations can be approved.', 409);
  }

  if (donation.hospitalRequestId) {
    const linkedRequest = await Request.findById(donation.hospitalRequestId);
    if (!linkedRequest || ['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(String(linkedRequest.status || '').toUpperCase())) {
      throw createHttpError('This linked hospital request is no longer open for donor supply.', 409);
    }
  }

  donation.status = 'APPROVED';
  donation.workflowStage = 'APPROVED_FOR_DELIVERY';
  donation.remarks = req.body.remarks || '';
  await donation.save();

  await createNotification({
    userId: donation.donorId,
    type: 'item',
    message: `Your item donation "${donation.itemName}" was approved. The item manager is waiting for delivery.`,
  });

  res.json(createApiResponse({ message: 'Item donation approved', data: serializeItemDonation(donation.toObject()) }));
}));

router.put('/item-donations/:id/reject', asyncHandler(async (req, res) => {
  const donation = await ItemDonation.findById(req.params.id);
  if (!donation) {
    throw createHttpError('Donation not found.', 404);
  }
  if (donation.status !== 'PENDING') {
    throw createHttpError('Only pending donations can be rejected.', 409);
  }

  const rejectionReason = String(req.body.rejectionReason || '').trim();
  if (rejectionReason.length < 5) {
    throw createHttpError('Provide a short rejection reason for the donor.', 400);
  }

  donation.status = 'REJECTED';
  donation.workflowStage = 'REJECTED';
  donation.remarks = rejectionReason;
  await donation.save();

  await createNotification({
    userId: donation.donorId,
    type: 'item',
    message: `Your item donation "${donation.itemName}" was rejected. Open the donation history to review the note.`,
  });

  res.json(createApiResponse({ message: 'Item donation rejected', data: serializeItemDonation(donation.toObject()) }));
}));

router.put('/item-donations/:id/receive', asyncHandler(async (req, res) => {
  const donation = await ItemDonation.findById(req.params.id);
  if (!donation) {
    throw createHttpError('Donation not found.', 404);
  }
  if (donation.status !== 'APPROVED') {
    throw createHttpError('Only approved donations can be marked as received.', 409);
  }

  let linkedRequest = null;
  let usedForRequest = 0;
  let surplusToInventory = safeNumber(donation.quantity, 0);

  if (donation.hospitalRequestId) {
    linkedRequest = await Request.findById(donation.hospitalRequestId);
    if (linkedRequest && !['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(String(linkedRequest.status || '').toUpperCase())) {
      const remainingUnits = safeNumber(linkedRequest.remainingUnits, linkedRequest.quantity);
      usedForRequest = Math.min(remainingUnits, safeNumber(donation.quantity, 0));
      surplusToInventory = Math.max(safeNumber(donation.quantity, 0) - usedForRequest, 0);
      if (usedForRequest > 0) {
        applyFulfillmentProgress(linkedRequest, usedForRequest);
        linkedRequest.modificationMessage =
          linkedRequest.status === ITEM_REQUEST_STATUSES.COMPLETED
            ? 'Completed using donor supply.'
            : 'Partially fulfilled using donor supply.';
        await linkedRequest.save();
      }
    }
  }

  if (surplusToInventory > 0) {
    await mergeIntoInventory({
      itemMasterId: donation.itemMasterId,
      itemName: donation.itemName,
      itemCode: donation.itemCode,
      itemCategory: donation.itemCategory,
      brand: donation.brand,
      unit: donation.unit,
      quantity: surplusToInventory,
      sourceType: usedForRequest > 0 ? 'DONOR_SURPLUS' : 'DONOR_DONATION',
    });
  }

  donation.status = 'RECEIVED';
  donation.workflowStage = 'RECEIVED_AT_HOSPITAL';
  donation.remarks = req.body.remarks || donation.remarks || '';
  await donation.save();

  await createNotification({
    userId: donation.donorId,
    type: 'item',
    message: `Your item donation "${donation.itemName}" was received successfully.`,
  });

  if (linkedRequest?.hospitalId) {
    const hospitalUser = await User.findOne({ hospitalId: linkedRequest.hospitalId, roles: ROLES.HOSPITAL_USER }).lean();
    if (hospitalUser) {
      await createNotification({
        userId: hospitalUser._id,
        type: 'request',
        message:
          linkedRequest.status === ITEM_REQUEST_STATUSES.COMPLETED
            ? `${linkedRequest.itemName || 'Your item request'} is now completed through donor supply.`
            : `${linkedRequest.itemName || 'Your item request'} received donor supply. Remaining quantity: ${linkedRequest.remainingUnits}.`,
      });
    }
  }

  res.json(createApiResponse({ message: 'Item donation received', data: serializeItemDonation(donation.toObject()) }));
}));

router.put('/item-donations/:id/finalize', asyncHandler(async (req, res) => {
  const donation = await ItemDonation.findById(req.params.id);
  if (!donation) {
    throw createHttpError('Donation not found.', 404);
  }
  if (donation.status !== 'RECEIVED') {
    throw createHttpError('Only received donations can be finalized.', 409);
  }

  donation.status = 'COMPLETED';
  donation.workflowStage = 'COMPLETED';
  await donation.save();

  await createNotification({
    userId: donation.donorId,
    type: 'item',
    message: `Your item donation "${donation.itemName}" is now completed.`,
  });

  res.json(createApiResponse({ message: 'Item donation finalized', data: serializeItemDonation(donation.toObject()) }));
}));

router.get('/inventory/summary', asyncHandler(async (_req, res) => {
  const stocks = await InventoryStock.find({ active: true }).lean();
  const totalSuppliesRecords = stocks.filter((item) => item.itemCategory === 'Medical Supplies').length;
  const totalEquipmentRecords = stocks.filter((item) => item.itemCategory === 'Medical Equipment').length;
  const lowStockCount = stocks.filter((item) => safeNumber(item.quantityAvailable, 0) <= safeNumber(item.lowStockThreshold, 5)).length;
  res.json(createApiResponse({
    message: 'Inventory summary retrieved',
    data: { totalSuppliesRecords, totalEquipmentRecords, lowStockCount, lowStockItems: lowStockCount, expiringSoonCount: 0 },
  }));
}));

module.exports = router;
