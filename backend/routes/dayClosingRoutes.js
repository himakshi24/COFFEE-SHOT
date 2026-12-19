const express = require('express');
const DayClosing = require('../models/DayClosing');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const amountFields = [
  'openingBalance',
  'actualCash',
  'cashSales',
  'upiSales',
  'includedCashExpenses',
];

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const closings = await DayClosing.find().sort({ businessDate: -1 });
    return res.status(200).json({ success: true, data: closings });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:businessDate', protect, adminOnly, async (req, res) => {
  if (!datePattern.test(req.params.businessDate)) {
    return res.status(400).json({ success: false, message: 'A valid business date is required.' });
  }
  try {
    const closing = await DayClosing.findOne({ businessDate: req.params.businessDate });
    return res.status(200).json({ success: true, data: closing });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:businessDate', protect, adminOnly, async (req, res) => {
  if (!datePattern.test(req.params.businessDate)) {
    return res.status(400).json({ success: false, message: 'A valid business date is required.' });
  }
  const amounts = {};
  for (const field of amountFields) {
    const value = Number(req.body[field]);
    if (!Number.isFinite(value) || value < 0) {
      return res.status(400).json({ success: false, message: `${field} must be a non-negative amount.` });
    }
    amounts[field] = Math.round(value * 100) / 100;
  }
  const orderCount = Number(req.body.orderCount);
  if (!Number.isInteger(orderCount) || orderCount < 0) {
    return res.status(400).json({ success: false, message: 'Order count must be a non-negative whole number.' });
  }

  const expectedCash = Math.round((
    amounts.openingBalance
    + amounts.cashSales
    - amounts.includedCashExpenses
  ) * 100) / 100;
  const difference = Math.round((amounts.actualCash - expectedCash) * 100) / 100;

  try {
    const closing = await DayClosing.findOneAndUpdate(
      { businessDate: req.params.businessDate },
      {
        ...amounts,
        orderCount,
        expectedCash,
        difference,
        closedAt: new Date(),
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return res.status(200).json({ success: true, data: closing });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
