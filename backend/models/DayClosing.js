const mongoose = require('mongoose');

const dayClosingSchema = new mongoose.Schema(
  {
    businessDate: {
      type: String,
      required: true,
      unique: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    openingBalance: { type: Number, required: true, min: 0 },
    actualCash: { type: Number, required: true, min: 0 },
    cashSales: { type: Number, required: true, min: 0 },
    upiSales: { type: Number, required: true, min: 0 },
    includedCashExpenses: { type: Number, required: true, min: 0 },
    expectedCash: { type: Number, required: true },
    difference: { type: Number, required: true },
    orderCount: { type: Number, required: true, min: 0 },
    closedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('DayClosing', dayClosingSchema);
