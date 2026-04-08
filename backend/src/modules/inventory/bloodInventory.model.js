const mongoose = require('mongoose');

const bloodInventorySchema = new mongoose.Schema(
  {
    bloodGroup: {
      type: String,
      trim: true,
      required: true,
      index: true,
      unique: true,
    },
    availableUnits: {
      type: Number,
      default: 0,
    },
    reservedUnits: {
      type: Number,
      default: 0,
    },
    sourceType: {
      type: String,
      trim: true,
      default: 'DONATION',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    lastDonationAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.BloodInventory ||
  mongoose.model('BloodInventory', bloodInventorySchema);
