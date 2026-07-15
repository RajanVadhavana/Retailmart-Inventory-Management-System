const mongoose = require('mongoose');

const salesLogSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    quantitySold: {
      type: Number,
      required: [true, 'Quantity sold is required'],
      min: [1, 'Quantity sold must be at least 1'],
    },
    timestamp: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: true }
);

salesLogSchema.index({ productId: 1, timestamp: -1 });

module.exports = mongoose.model('SalesLog', salesLogSchema);
