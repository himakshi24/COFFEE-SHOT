const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema(
  {
    occurredAt: {
      type: Date,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ['cash', 'upi'],
    },
    includeInClosing: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Expense', expenseSchema);
