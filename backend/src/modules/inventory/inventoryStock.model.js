const mongoose = require('mongoose');

const inventoryStockSchema = new mongoose.Schema(
  {
    itemMasterId: { type: mongoose.Schema.Types.ObjectId, ref: 'ItemCatalog', default: null, index: true },
    itemName: { type: String, required: true, trim: true },
    itemCode: { type: String, trim: true, default: '' },
    itemCategory: { type: String, trim: true, default: 'Medical Supplies', index: true },
    brand: { type: String, trim: true, default: '' },
    unit: { type: String, trim: true, default: 'Unit' },
    quantityAvailable: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 5 },
    sourceType: {
      type: String,
      enum: ['SEED', 'DONOR_DONATION', 'DONOR_SURPLUS', 'ADJUSTMENT'],
      default: 'SEED',
    },
    locationLabel: { type: String, trim: true, default: 'Central Inventory' },
    active: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.InventoryStock ||
  mongoose.model('InventoryStock', inventoryStockSchema);
