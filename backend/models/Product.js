const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    minSafetyStock: {
      type: Number,
      required: [true, 'Minimum safety stock is required'],
      min: [0, 'Safety stock cannot be negative'],
      default: 10,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);
