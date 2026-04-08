const express = require('express');

const ROLES = require('../../constants/roles');
const authMiddleware = require('../../middlewares/auth.middleware');
const { requireRoles } = require('../../middlewares/auth.middleware');
const createApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const FundDonation = require('../fundDonations/fundDonations.model');
const Hospital = require('../hospitals/hospitals.model');
const { serializeFundDonation, serializeUser } = require('../../utils/serializers');
const {
  DONATION_STATUSES,
  ensureFundDonationReviewable,
} = require('../fundDonations/fundWorkflow');

const router = express.Router();

router.use(authMiddleware, requireRoles(ROLES.FUND_MANAGER));

router.get('/stats', asyncHandler(async (_req, res) => {
  const [pending, verified, rejected, pendingDocs, verifiedDocs, activeHospitals] = await Promise.all([
    FundDonation.countDocuments({ status: { $in: [DONATION_STATUSES.PENDING_VERIFICATION, 'PENDING'] } }),
    FundDonation.countDocuments({ status: DONATION_STATUSES.VERIFIED }),
    FundDonation.countDocuments({ status: DONATION_STATUSES.REJECTED }),
    FundDonation.find({ status: { $in: [DONATION_STATUSES.PENDING_VERIFICATION, 'PENDING'] } }).lean(),
    FundDonation.find({ status: DONATION_STATUSES.VERIFIED }).lean(),
    Hospital.countDocuments({ status: 'ACTIVE' }),
  ]);
  const totalPendingAmount = pendingDocs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalVerifiedAmount = verifiedDocs.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  res.json(createApiResponse({
    message: 'Fund manager stats retrieved',
    data: {
      totalPending: pending,
      totalVerified: verified,
      totalRejected: rejected,
      totalPendingAmount,
      totalVerifiedAmount,
      activeHospitals,
    },
  }));
}));

router.get('/funds', asyncHandler(async (_req, res) => {
  const funds = await FundDonation.find({}).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Funds retrieved', data: funds.map(serializeFundDonation) }));
}));

router.get('/funds/pending', asyncHandler(async (_req, res) => {
  const funds = await FundDonation.find({
    status: { $in: [DONATION_STATUSES.PENDING_VERIFICATION, 'PENDING'] },
  }).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Pending funds retrieved', data: funds.map(serializeFundDonation) }));
}));

router.get('/funds/status/:status', asyncHandler(async (req, res) => {
  const funds = await FundDonation.find({ status: String(req.params.status || '').toUpperCase() }).sort({ createdAt: -1 }).lean();
  res.json(createApiResponse({ message: 'Funds by status retrieved', data: funds.map(serializeFundDonation) }));
}));

router.put('/funds/:id/verify', asyncHandler(async (req, res) => {
  const fundRecord = await FundDonation.findById(req.params.id);
  ensureFundDonationReviewable(fundRecord);

  fundRecord.status = DONATION_STATUSES.VERIFIED;
  fundRecord.reviewNote = String(req.query.remarks || '').trim();
  fundRecord.verifiedAt = new Date();
  fundRecord.rejectedAt = null;
  await fundRecord.save();

  const fund = fundRecord.toObject();
  res.json(createApiResponse({ message: 'Fund donation verified', data: serializeFundDonation(fund) }));
}));

router.put('/funds/:id/reject', asyncHandler(async (req, res) => {
  const fundRecord = await FundDonation.findById(req.params.id);
  ensureFundDonationReviewable(fundRecord);

  const note = String(req.query.remarks || '').trim();
  if (note.length < 5) {
    const error = new Error('Add a short rejection reason before rejecting this donation.');
    error.statusCode = 400;
    throw error;
  }

  fundRecord.status = DONATION_STATUSES.REJECTED;
  fundRecord.reviewNote = note;
  fundRecord.rejectedAt = new Date();
  fundRecord.verifiedAt = null;
  await fundRecord.save();

  const fund = fundRecord.toObject();
  res.json(createApiResponse({ message: 'Fund donation rejected', data: serializeFundDonation(fund) }));
}));

router.get('/profile', asyncHandler(async (req, res) => {
  res.json(createApiResponse({ message: 'Fund manager profile retrieved', data: serializeUser(req.user) }));
}));

module.exports = router;
