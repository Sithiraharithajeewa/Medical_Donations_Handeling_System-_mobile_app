const mongoose = require('mongoose');

const fundDonationSchema = new mongoose.Schema(
  {
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    donorName: { type: String, trim: true, required: true },
    donorEmail: { type: String, trim: true, lowercase: true, default: '' },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null, index: true },
    hospitalName: { type: String, trim: true, default: '' },
    donationPurpose: { type: String, trim: true, default: 'DIRECT_HOSPITAL_SUPPORT' },
    amount: { type: Number, required: true },
    paymentMethod: { type: String, trim: true, default: '' },
    paymentReference: { type: String, trim: true, default: '', index: true },
    transactionId: { type: String, trim: true, default: '' },
    paymentDate: { type: Date, default: null },
    bankName: { type: String, trim: true, default: '' },
    branchName: { type: String, trim: true, default: '' },
    accountHolderName: { type: String, trim: true, default: '' },
    paymentSlipUrl: { type: String, trim: true, default: '' },
    remarks: { type: String, trim: true, default: '' },
    reviewNote: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'],
      default: 'PENDING_VERIFICATION',
      index: true,
    },
    verifiedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.FundDonation ||
  mongoose.model('FundDonation', fundDonationSchema);
