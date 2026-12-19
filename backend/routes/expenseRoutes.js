const express = require('express');
const Expense = require('../models/Expense');
const ExpenseCategory = require('../models/ExpenseCategory');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();
const paymentMethods = new Set(['cash', 'upi']);
const defaultCategories = [
  'Grocery',
  'Vegetables',
  'Paneer',
  'Coal',
  'Gas',
  'Electric bill',
  'Bank deposit',
  'Cafe rent',
  'Staff payoff',
  'Curd',
  'Ice cube',
  'Ice cream',
  'Noodles',
  'Packing materials',
  'Housekeeping material',
  'Petrol / diesel',
  'Conveyance',
  'Maintenance',
  'Milk',
  'Spices',
  'Burger bun',
];

const normalizeExpense = (body) => {
  const amount = Number(body.amount);
  const occurredAt = new Date(body.occurredAt);
  const category = String(body.category || '').trim();
  const reason = String(body.reason || '').trim();
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Enter an expense amount greater than zero.' };
  }
  if (!Number.isFinite(occurredAt.getTime())) {
    return { error: 'Enter a valid expense date and time.' };
  }
  if (!category || category.length > 60) {
    return { error: 'Choose a valid expense category.' };
  }
  if (!reason || reason.length > 300) {
    return { error: 'Enter a reason up to 300 characters.' };
  }
  if (!paymentMethods.has(body.paymentMethod)) {
    return { error: 'Choose cash or UPI as the payment method.' };
  }
  if (body.includeInClosing !== undefined && typeof body.includeInClosing !== 'boolean') {
    return { error: 'The closing inclusion setting must be true or false.' };
  }

  return {
    value: {
      amount: Math.round(amount * 100) / 100,
      occurredAt,
      category,
      reason,
      paymentMethod: body.paymentMethod,
      includeInClosing: body.includeInClosing !== false,
    },
  };
};

router.get('/categories', protect, adminOnly, async (req, res) => {
  try {
    const categories = await ExpenseCategory.find().sort({ name: 1 });
    return res.status(200).json({
      success: true,
      data: [
        ...defaultCategories.map((name) => ({ name, isDefault: true })),
        ...categories
          .filter((category) => (
            !defaultCategories.some((name) => name.toLowerCase() === category.name.toLowerCase())
          ))
          .map((category) => ({ id: category._id, name: category.name, isDefault: false })),
      ],
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/categories', protect, adminOnly, async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name || name.length > 60) {
    return res.status(400).json({ success: false, message: 'Category name is required and must be 60 characters or fewer.' });
  }
  if (defaultCategories.some((category) => category.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ success: false, message: 'That default expense category already exists.' });
  }

  try {
    const category = await ExpenseCategory.create({ name });
    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'That expense category already exists.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/categories/:id', protect, adminOnly, async (req, res) => {
  try {
    const category = await ExpenseCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Expense category not found.' });
    }
    if (await Expense.exists({ category: category.name })) {
      return res.status(409).json({ success: false, message: 'This category is used by expenses and cannot be deleted.' });
    }
    await category.deleteOne();
    return res.status(200).json({ success: true, message: 'Expense category deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const query = {};
    if (req.query.from || req.query.to) {
      query.occurredAt = {};
      if (req.query.from) query.occurredAt.$gte = new Date(req.query.from);
      if (req.query.to) query.occurredAt.$lte = new Date(req.query.to);
      if (
        Object.values(query.occurredAt).some((date) => !Number.isFinite(date.getTime()))
      ) {
        return res.status(400).json({ success: false, message: 'Expense date filters must be valid dates.' });
      }
    }
    const expenses = await Expense.find(query).sort({ occurredAt: -1 });
    return res.status(200).json({ success: true, data: expenses });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', protect, adminOnly, async (req, res) => {
  const normalized = normalizeExpense(req.body);
  if (normalized.error) {
    return res.status(400).json({ success: false, message: normalized.error });
  }

  try {
    const expense = await Expense.create(normalized.value);
    return res.status(201).json({ success: true, data: expense });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  const normalized = normalizeExpense(req.body);
  if (normalized.error) {
    return res.status(400).json({ success: false, message: normalized.error });
  }

  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, normalized.value, {
      new: true,
      runValidators: true,
    });
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found.' });
    }
    return res.status(200).json({ success: true, data: expense });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found.' });
    }
    return res.status(200).json({ success: true, message: 'Expense deleted.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
