const mongoose = require('mongoose');

const batchSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    batchNo: {
      type: String,
      required: [true, 'Batch number is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
    },
    receivedDate: {
      type: Date,
      required: [true, 'Received date is required'],
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['Active', 'Pulled', 'Cleared'],
        message: '{VALUE} is not a valid batch status',
      },
      default: 'Active',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Batch', batchSchema);
