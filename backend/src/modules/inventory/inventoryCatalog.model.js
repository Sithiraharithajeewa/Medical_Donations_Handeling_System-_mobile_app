const mongoose = require('mongoose');

const itemCatalogSchema = new mongoose.Schema(
  {
    itemName: { type: String, required: true, trim: true },
    itemCode: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'Medical Supplies' },
    unit: { type: String, trim: true, default: 'Piece' },
    brands: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports =
  mongoose.models.ItemCatalog ||
  mongoose.model('ItemCatalog', itemCatalogSchema);
