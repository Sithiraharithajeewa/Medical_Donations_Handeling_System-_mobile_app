const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    requestType: {
      type: String,
      enum: ['BLOOD', 'ITEM', 'FUND'],
      required: true,
      index: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
      index: true,
    },
    hospitalName: { type: String, required: true, trim: true },
    createdByUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    itemMasterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ItemCatalog',
      default: null,
    },
    itemName: { type: String, trim: true, default: '' },
    itemCode: { type: String, trim: true, default: '' },
    itemCategory: { type: String, trim: true, default: '' },
    requestTitle: { type: String, trim: true, default: '' },
    requestCategory: { type: String, trim: true, default: '' },
    preferredBrand: { type: String, trim: true, default: '' },
    authorizedPersonName: { type: String, trim: true, default: '' },
    authorizedPersonProfession: { type: String, trim: true, default: '' },
    authorizedPersonPhone: { type: String, trim: true, default: '' },
    bankName: { type: String, trim: true, default: '' },
    accountHolderName: { type: String, trim: true, default: '' },
    accountNumber: { type: String, trim: true, default: '' },
    branchName: { type: String, trim: true, default: '' },
    quantity: { type: Number, default: 0 },
    unit: { type: String, trim: true, default: 'units' },
    bloodGroup: { type: String, trim: true, default: '' },
    priority: {
      type: String,
      enum: ['EMERGENCY', 'HIGH', 'MEDIUM', 'LOW'],
      default: 'MEDIUM',
      index: true,
    },
    isUrgent: { type: Boolean, default: false, index: true },
    description: { type: String, trim: true, default: '' },
    requiredDate: { type: Date, required: true },
    status: {
      type: String,
      enum: [
        'PENDING',
        'APPROVED',
        'APPROVED_BLOOD',
        'APPROVED_FUND',
        'OPEN',
        'APPLIED',
        'MATCHED',
        'SCHEDULED',
        'PARTIAL',
        'PARTIALLY_FUNDED',
        'REJECTED',
        'IN_PROGRESS',
        'PARTIALLY_FULFILLED',
        'COMPLETED',
        'FUNDED',
        'EXPIRED',
        'CANCELLED',
        'COLLECTED',
        'TESTED',
      ],
      default: 'PENDING',
      index: true,
    },
    fulfilledUnits: { type: Number, default: 0 },
    matchedUnits: { type: Number, default: 0 },
    remainingUnits: { type: Number, default: 0 },
    availableInInventory: { type: Number, default: 0 },
    fulfillmentStatus: { type: String, trim: true, default: 'PENDING_REVIEW' },
    remarks: { type: String, trim: true, default: '' },
    modificationMessage: { type: String, trim: true, default: '' },
    editableUntil: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    publishedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

requestSchema.pre('save', function syncRequestUnits(next) {
  if (!this.remainingUnits && this.quantity) {
    this.remainingUnits = this.quantity;
  }

  if (this.fulfilledUnits > this.quantity) {
    this.fulfilledUnits = this.quantity;
  }

  this.remainingUnits = Math.max((this.quantity || 0) - (this.fulfilledUnits || 0), 0);
  next();
});

module.exports = mongoose.models.Request || mongoose.model('Request', requestSchema);
