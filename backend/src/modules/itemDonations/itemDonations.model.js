const mongoose = require('mongoose');

const itemDonationSchema = new mongoose.Schema(
  {
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    donorName: { type: String, trim: true, required: true },
    donorEmail: { type: String, trim: true, lowercase: true, default: '' },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null, index: true },
    hospitalName: { type: String, trim: true, default: '' },
    assignedHospitalName: { type: String, trim: true, default: '' },
    hospitalRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', default: null, index: true },
    donationPurpose: { type: String, trim: true, default: 'GENERAL_DONATION_OFFER' },
    itemType: { type: String, trim: true, default: 'SUPPLY' },
    itemMasterId: { type: mongoose.Schema.Types.ObjectId, ref: 'ItemCatalog', default: null },
    itemName: { type: String, trim: true, required: true },
    itemCode: { type: String, trim: true, default: '' },
    itemCategory: { type: String, trim: true, default: '' },
    brand: { type: String, trim: true, default: '' },
    quantity: { type: Number, default: 1 },
    unit: { type: String, trim: true, default: 'units' },
    preferredDonationMethod: { type: String, trim: true, default: '' },
    pickupAddress: { type: String, trim: true, default: '' },
    preferredDate: { type: String, trim: true, default: '' },
    preferredTime: { type: String, trim: true, default: '' },
    safeForMedicalUse: { type: Boolean, default: true },
    unusedItems: { type: Boolean, default: false },
    knownDefects: { type: String, trim: true, default: '' },
    imageUrls: { type: [String], default: [] },
    documentUrls: { type: [String], default: [] },
    declarationAccepted: { type: Boolean, default: false },
    description: { type: String, trim: true, default: '' },
    remarks: { type: String, trim: true, default: '' },
    workflowStage: { type: String, trim: true, default: 'PENDING_REVIEW' },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'RECEIVED', 'COMPLETED'],
      default: 'PENDING',
      index: true,
    },
    isEmergencyItem: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.ItemDonation ||
  mongoose.model('ItemDonation', itemDonationSchema);
