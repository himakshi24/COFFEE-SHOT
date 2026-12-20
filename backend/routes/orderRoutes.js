/**
 * @openapi
 * /api/orders:
 *   get:
 *     summary: Get all orders (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of orders
 *   post:
 *     summary: Place a guest food order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - items
 *             properties:
 *               customerName:
 *                 type: string
 *               customerEmail:
 *                 type: string
 *                 format: email
 *               contactNumber:
 *                 type: string
 *               tableNumber:
 *                 type: string
 *               guestCount:
 *                 type: integer
 *               registerId:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [cart, held, placed, preparing, ready, completed]
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, upi]
 *               paymentStatus:
 *                 type: string
 *                 enum: [unpaid, paid]
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - itemId
 *                     - name
 *                     - price
 *                     - quantity
 *                   properties:
 *                     itemId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     price:
 *                       type: number
 *                     quantity:
 *                       type: number
 *                     image:
 *                       type: string
 *     responses:
 *       201:
 *          description: Order placed successfully; customer website orders apply valid item-specific offers to menu prices
 * /api/orders/available-tables:
 *   get:
 *     summary: Get table numbers that are not currently reserved
 *     responses:
 *       200:
 *         description: Available table numbers only; no order or customer details are returned
 * /api/orders/tables/release:
 *   patch:
 *     summary: Release synced table reservations (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tableNumbers]
 *             properties:
 *               tableNumbers:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 example: [4, 5]
 *     responses:
 *       200:
 *         description: Table reservations released
 * /api/orders/settle:
 *   post:
 *     summary: Place and settle a guest order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items, paymentMethod]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, upi, split]
 *               paymentSplits:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [paymentMethod, amount]
 *                   properties:
 *                     paymentMethod:
 *                       type: string
 *                       enum: [cash, upi]
 *                     amount:
 *                       type: number
 *               customerName:
 *                 type: string
 *               customerEmail:
 *                 type: string
 *                 format: email
 *               contactNumber:
 *                 type: string
 *               tableNumber:
 *                 type: string
 *               guestCount:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Order settled successfully
 * /api/orders/held:
 *   get:
 *     summary: List held orders for a register
 *     parameters:
 *       - in: query
 *         name: registerId
 *         required: true
 *         schema:
 *           type: string
 *   post:
 *     summary: Hold an order for a register
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [items, registerId]
 *             properties:
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *               registerId:
 *                 type: string
 *               customerName:
 *                 type: string
 *               customerEmail:
 *                 type: string
 *                 format: email
 *               contactNumber:
 *                 type: string
 *               tableNumber:
 *                 type: string
 *               guestCount:
 *                 type: integer
 * /api/orders/held/{id}/resume:
 *   post:
 *     summary: Resume and remove a held order
 * /api/orders/pos:
 *   get:
 *     summary: List orders created at a POS register
 * /api/orders/pos/{id}/status:
 *   patch:
 *     summary: Update the pickup status of a POS order
 * /api/orders/pos/{id}/settle:
 *   post:
 *     summary: Record payment and complete a POS order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [registerId, paymentMethod]
 *             properties:
 *               registerId:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, upi, split]
 *               paymentSplits:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [paymentMethod, amount]
 *                   properties:
 *                     paymentMethod:
 *                       type: string
 *                       enum: [cash, upi]
 *                     amount:
 *                       type: number
 *     responses:
 *       200:
 *         description: Payment recorded and order marked completed
 * /api/orders/pos/{id}/payment-method:
 *   patch:
 *     summary: Update the payment method of a completed POS order
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [registerId, paymentMethod]
 *             properties:
 *               registerId:
 *                 type: string
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, upi]
 *     responses:
 *       200:
 *         description: Payment method updated
 * /api/orders/pos/{id}:
 *   delete:
 *     summary: Delete a POS order
 * /api/orders/pos/{id}/items/{itemId}:
 *   delete:
 *     summary: Remove an item from a POS order
 * /api/orders/{id}:
 *   put:
 *     summary: Update an existing order (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [cart, held, placed, preparing, ready, completed]
 *               tableNumber:
 *                 type: string
 *               guestCount:
 *                 type: integer
 *               registerId:
 *                 type: string
 *               paymentStatus:
 *                 type: string
 *                 enum: [unpaid, paid]
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, upi, split]
 *               paymentSplits:
 *                 type: array
 *                 items:
 *                   type: object
 *               customerName:
 *                 type: string
 *               customerEmail:
 *                 type: string
 *                 format: email
 *               contactNumber:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Order updated successfully
 */
const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const getActiveMenuOffers = require('../utils/getActiveMenuOffers');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const paymentMethods = new Set(['cash', 'upi']);
const registerIdPattern = /^[a-f0-9-]{36}$/i;
const tableNumbers = Array.from({ length: 20 }, (_, index) => index + 1);
const reservationStatuses = ['placed', 'preparing', 'ready', 'completed'];

const getTableNumbers = (tableNumber) => (
  [...new Set((String(tableNumber || '').match(/\d+/g) || [])
    .map(Number)
    .filter((number) => tableNumbers.includes(number)))]
);

const isReservationReleased = (order) => {
  if (!order.tableReservationReleasedAt) return false;
  const releasedAt = new Date(order.tableReservationReleasedAt || 0).getTime();
  const assignedAt = new Date(order.tableReservationUpdatedAt || order.createdAt || 0).getTime();
  return Number.isFinite(releasedAt) && releasedAt >= assignedAt;
};

const getReservedTableNumbers = async (exceptOrderId) => {
  const orders = await Order.find({
    status: { $in: reservationStatuses },
    ...(exceptOrderId ? { _id: { $ne: exceptOrderId } } : {}),
  });
  const reserved = new Set();

  orders.forEach((order) => {
    if (isReservationReleased(order)) return;
    getTableNumbers(order.tableNumber).forEach((number) => reserved.add(number));
  });

  return reserved;
};

const validateOrderItems = async (items, { applyMenuOffers = false } = {}) => {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('At least one menu item is required to create an order.');
    error.statusCode = 400;
    throw error;
  }

  const itemIds = items.map((item) => String(item && (item.itemId || item.id || item._id) || ''));
  if (itemIds.some((itemId) => !itemId)) {
    const error = new Error('Every order item must reference a menu item.');
    error.statusCode = 400;
    throw error;
  }

  const menuItems = await MenuItem.find({ _id: { $in: [...new Set(itemIds)] } });
  const menuItemsById = new Map(menuItems.map((item) => [String(item._id), item]));
  const missingItemId = itemIds.find((itemId) => !menuItemsById.has(itemId));
  if (missingItemId) {
    const error = new Error('One or more menu items were not found.');
    error.statusCode = 404;
    throw error;
  }

  const offersByItemId = applyMenuOffers
    ? await getActiveMenuOffers([...menuItemsById.keys()])
    : new Map();

  const normalizedItems = items.map((item, index) => {
    const menuItem = menuItemsById.get(itemIds[index]);
    const quantity = Number(item.quantity);
    const originalPrice = Number(menuItem.price);
    const offer = offersByItemId.get(itemIds[index]);
    const requestedDiscount = Number(offer && offer.discountPercent);
    const discountPercent = Number.isFinite(requestedDiscount)
      && requestedDiscount >= 1
      && requestedDiscount <= 100
      ? requestedDiscount
      : 0;
    const price = discountPercent
      ? Math.round(originalPrice * (100 - discountPercent)) / 100
      : originalPrice;

    if (menuItem.isAvailable === false || !Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Order items must be available and have a positive whole-number quantity.');
    }

    if (!Number.isFinite(price) || price < 0) {
      throw new Error('A menu item has an invalid price.');
    }

    return {
      itemId: String(menuItem._id),
      name: menuItem.name,
      price,
      quantity,
      image: menuItem.image || '',
      ...(discountPercent ? { originalPrice, discountPercent } : {}),
    };
  });

  return {
    items: normalizedItems,
    totalAmount: normalizedItems.reduce(
      (total, item) => total + Math.round(item.price * 100) * item.quantity,
      0
    ) / 100,
  };
};

const validateRegisterId = (registerId) => (
  typeof registerId === 'string' && registerIdPattern.test(registerId)
);

const normalizeGuestCount = (guestCount) => {
  if (guestCount === undefined || guestCount === null || guestCount === '') return null;
  const parsedGuestCount = Number(guestCount);
  return Number.isInteger(parsedGuestCount) && parsedGuestCount > 0
    ? parsedGuestCount
    : NaN;
};

const normalizeOrderItems = (items = []) => {
  return items.map((item) => {
    const quantity = Number(item.quantity || 1);
    const price = Number(item.price || item.itemPrice || 0);

    return {
      itemId: String(item.itemId || item.id || item._id || ''),
      name: String(item.name || 'Food item'),
      price: Number.isFinite(price) ? price : 0,
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      image: item.image || '',
    };
  });
};

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/online', protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find({ registerId: null }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/available-tables', async (req, res) => {
  try {
    const reserved = await getReservedTableNumbers();
    const availableTables = tableNumbers.filter((number) => !reserved.has(number));
    return res.status(200).json({ success: true, data: { availableTables } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/tables/release', protect, adminOnly, async (req, res) => {
  const { tableNumbers: requestedTables } = req.body;
  if (
    !Array.isArray(requestedTables)
    || requestedTables.length === 0
    || requestedTables.some((number) => !Number.isInteger(number) || !tableNumbers.includes(number))
  ) {
    return res.status(400).json({ success: false, message: 'Provide one or more valid table numbers from 1 to 20.' });
  }

  try {
    const tablesToRelease = new Set(requestedTables);
    const orders = await Order.find({ status: { $in: reservationStatuses } });
    const matchingOrders = orders.filter((order) => (
      !isReservationReleased(order)
      && getTableNumbers(order.tableNumber).some((number) => tablesToRelease.has(number))
    ));
    const releasedAt = new Date();
    await Promise.all(matchingOrders.map((order) => {
      order.tableReservationReleasedAt = releasedAt;
      return order.save();
    }));

    return res.status(200).json({
      success: true,
      message: 'Table availability synced successfully.',
      data: { releasedOrders: matchingOrders.length, releasedAt: releasedAt.toISOString() },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/held', async (req, res) => {
  const { registerId } = req.query;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  try {
    const orders = await Order.find({ status: 'held', registerId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/pos', async (req, res) => {
  const { registerId } = req.query;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  try {
    const orders = await Order.find({ registerId }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/pos/:id/status', async (req, res) => {
  const { registerId, status } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }
  if (!['ready', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be ready or completed.' });
  }

  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.registerId !== registerId || !['placed', 'preparing', 'ready'].includes(order.status)) {
      return res.status(404).json({ success: false, message: 'Active order not found.' });
    }
    if (status === 'completed' && order.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Record payment before marking this order as picked up.',
      });
    }

    order.status = status;
    await order.save();
    return res.status(200).json({ success: true, message: 'Order status updated.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/pos/:id/settle', async (req, res) => {
  const { registerId, paymentMethod, paymentSplits = [] } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }
  const isSplitPayment = paymentMethod === 'split';
  if (!paymentMethods.has(paymentMethod) && !isSplitPayment) {
    return res.status(400).json({ success: false, message: 'Payment method must be cash, upi, or split.' });
  }
  if (!Array.isArray(paymentSplits)) {
    return res.status(400).json({ success: false, message: 'Payment splits must be an array.' });
  }
  if (
    (isSplitPayment && paymentSplits.length !== 2)
    || (!isSplitPayment && paymentSplits.length > 0)
  ) {
    return res.status(400).json({
      success: false,
      message: isSplitPayment
        ? 'Split payment must contain exactly two payment entries.'
        : 'Payment splits can only be sent with the split payment method.',
    });
  }

  const normalizedPaymentSplits = isSplitPayment
    ? paymentSplits.map((split) => ({
      paymentMethod: split && split.paymentMethod,
      amount: Number(split && split.amount),
    }))
    : [];
  if (
    isSplitPayment
    && normalizedPaymentSplits.some((split) => (
      !paymentMethods.has(split.paymentMethod)
      || !Number.isFinite(split.amount)
      || split.amount <= 0
      || Math.abs(split.amount * 100 - Math.round(split.amount * 100)) > 1e-8
    ))
  ) {
    return res.status(400).json({
      success: false,
      message: 'Each split payment needs a valid cash or upi method and a positive amount with up to two decimals.',
    });
  }

  try {
    const order = await Order.findById(req.params.id);
    if (
      !order
      || order.registerId !== registerId
      || !['placed', 'preparing', 'ready', 'completed'].includes(order.status)
    ) {
      return res.status(404).json({ success: false, message: 'Settleable order not found.' });
    }
    if (order.paymentStatus === 'paid') {
      return res.status(409).json({ success: false, message: 'This order is already paid.' });
    }

    if (
      isSplitPayment
      && normalizedPaymentSplits.reduce(
        (sum, split) => sum + Math.round(split.amount * 100),
        0
      ) !== Math.round(order.totalAmount * 100)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Split payment amounts must equal the order total.',
      });
    }

    order.status = 'completed';
    order.paymentStatus = 'paid';
    order.paymentMethod = paymentMethod;
    order.paymentSplits = normalizedPaymentSplits;
    order.settledAt = new Date();
    await order.save();
    return res.status(200).json({ success: true, message: 'Order settled successfully.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.patch('/pos/:id/payment-method', async (req, res) => {
  const { registerId, paymentMethod } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }
  if (!paymentMethods.has(paymentMethod)) {
    return res.status(400).json({ success: false, message: 'Payment method must be cash or upi.' });
  }

  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.registerId !== registerId || order.status !== 'completed') {
      return res.status(404).json({ success: false, message: 'Completed order not found.' });
    }

    order.paymentMethod = paymentMethod;
    order.paymentSplits = [];
    await order.save();
    return res.status(200).json({ success: true, message: 'Payment method updated.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/pos/:id/items/:itemId', async (req, res) => {
  const { registerId } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  try {
    const order = await Order.findById(req.params.id);
    if (!order || order.registerId !== registerId || !['placed', 'preparing', 'ready'].includes(order.status)) {
      return res.status(404).json({ success: false, message: 'Active order not found.' });
    }

    const remainingItems = order.items.filter((item) => item.itemId !== req.params.itemId);
    if (remainingItems.length === order.items.length) {
      return res.status(404).json({ success: false, message: 'Order item not found.' });
    }
    if (remainingItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'An order must contain at least one item. Delete the order instead.',
      });
    }

    order.items = remainingItems;
    order.totalAmount = remainingItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
    await order.save();
    return res.status(200).json({ success: true, message: 'Order item removed.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/pos/:id', async (req, res) => {
  const { registerId } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  try {
    const order = await Order.findOneAndDelete({
      _id: req.params.id,
      registerId,
    });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    return res.status(200).json({ success: true, message: 'Order deleted.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/held', async (req, res) => {
  const {
    items = [],
    registerId,
    customerName = 'Guest',
    customerEmail = '',
    contactNumber = '',
    tableNumber = '',
    guestCount,
  } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  const normalizedEmail = String(customerEmail || '').trim().toLowerCase();
  const normalizedContactNumber = String(contactNumber || '').replace(/[\s()-]/g, '');
  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }
  if (normalizedContactNumber && !/^\+[1-9]\d{6,14}$/.test(normalizedContactNumber)) {
    return res.status(400).json({ success: false, message: 'A valid international contact number is required.' });
  }
  const normalizedGuestCount = normalizeGuestCount(guestCount);
  if (Number.isNaN(normalizedGuestCount)) {
    return res.status(400).json({ success: false, message: 'Guest count must be a positive whole number.' });
  }

  try {
    const validatedOrder = await validateOrderItems(items);
    const order = await Order.create({
      customerName: String(customerName || 'Guest').trim() || 'Guest',
      customerEmail: normalizedEmail,
      contactNumber: normalizedContactNumber,
      tableNumber: String(tableNumber || '').trim().slice(0, 100),
      guestCount: normalizedGuestCount,
      ...validatedOrder,
      status: 'held',
      registerId,
    });
    return res.status(201).json({ success: true, message: 'Order held successfully.', data: order });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, message: error.message });
  }
});

router.post('/held/:id/resume', async (req, res) => {
  const { registerId } = req.body;
  if (!validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  try {
    const order = await Order.findOneAndDelete({
      _id: req.params.id,
      status: 'held',
      registerId,
    });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Held order not found.' });
    }
    return res.status(200).json({ success: true, message: 'Held order resumed.', data: order });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/settle', async (req, res) => {
  const {
    items = [],
    paymentMethod,
    paymentSplits = [],
    registerId,
    customerName = 'Guest',
    customerEmail = '',
    contactNumber = '',
    tableNumber = '',
    guestCount,
  } = req.body;
  const isSplitPayment = paymentMethod === 'split';
  if (!Array.isArray(paymentSplits)) {
    return res.status(400).json({ success: false, message: 'Payment splits must be an array.' });
  }
  if (!isSplitPayment && !paymentMethods.has(paymentMethod)) {
    return res.status(400).json({
      success: false,
      message: 'Payment method must be cash, upi, or split.',
    });
  }
  if (isSplitPayment && (!Array.isArray(paymentSplits) || paymentSplits.length !== 2)) {
    return res.status(400).json({
      success: false,
      message: 'Split payment must contain exactly two payment entries.',
    });
  }
  if (!isSplitPayment && paymentSplits.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Payment splits can only be sent with the split payment method.',
    });
  }
  if (registerId && !validateRegisterId(registerId)) {
    return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
  }

  const normalizedEmail = String(customerEmail || '').trim().toLowerCase();
  const normalizedContactNumber = String(contactNumber || '').replace(/[\s()-]/g, '');
  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }
  if (normalizedContactNumber && !/^\+[1-9]\d{6,14}$/.test(normalizedContactNumber)) {
    return res.status(400).json({ success: false, message: 'A valid international contact number is required.' });
  }
  const normalizedGuestCount = normalizeGuestCount(guestCount);
  if (Number.isNaN(normalizedGuestCount)) {
    return res.status(400).json({ success: false, message: 'Guest count must be a positive whole number.' });
  }

  try {
    const validatedOrder = await validateOrderItems(items);
    const normalizedTableNumber = String(tableNumber || '').trim().slice(0, 100);
    const requestedTables = getTableNumbers(normalizedTableNumber);
    if (requestedTables.length) {
      const reservedTables = await getReservedTableNumbers();
      const unavailableTable = requestedTables.find((number) => reservedTables.has(number));
      if (unavailableTable) {
        return res.status(409).json({
          success: false,
          message: `Table ${unavailableTable} is already reserved. Choose another available table.`,
        });
      }
    }
    const normalizedPaymentSplits = isSplitPayment
      ? paymentSplits.map((split) => ({
        paymentMethod: split && split.paymentMethod,
        amount: Number(split && split.amount),
      }))
      : [];
    if (
      isSplitPayment
      && normalizedPaymentSplits.some((split) => (
        !paymentMethods.has(split.paymentMethod)
        || !Number.isFinite(split.amount)
        || split.amount <= 0
        || Math.abs(split.amount * 100 - Math.round(split.amount * 100)) > 1e-8
      ))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Each split payment needs a valid cash or upi method and a positive amount with up to two decimals.',
      });
    }
    if (
      isSplitPayment
      && normalizedPaymentSplits.reduce((sum, split) => sum + Math.round(split.amount * 100), 0)
        !== Math.round(validatedOrder.totalAmount * 100)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Split payment amounts must equal the order total.',
      });
    }

    const order = await Order.create({
      customerName: String(customerName || 'Guest').trim() || 'Guest',
      customerEmail: normalizedEmail,
      contactNumber: normalizedContactNumber,
      tableNumber: normalizedTableNumber,
      tableReservationUpdatedAt: requestedTables.length ? new Date() : null,
      guestCount: normalizedGuestCount,
      ...validatedOrder,
      status: 'completed',
      paymentStatus: 'paid',
      paymentMethod: isSplitPayment ? 'split' : paymentMethod,
      paymentSplits: normalizedPaymentSplits,
      settledAt: new Date(),
      ...(registerId ? { registerId } : {}),
    });
    return res.status(201).json({ success: true, message: 'Order settled successfully.', data: order });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, message: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      items = [],
      customerName = 'Guest',
      customerEmail = '',
      contactNumber = '',
      registerId,
      tableNumber = '',
      guestCount,
    } = req.body;
    const normalizedEmail = String(customerEmail || '').trim().toLowerCase();
    const normalizedContactNumber = String(contactNumber || '').replace(/[\s()-]/g, '');

    if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (normalizedContactNumber && !/^\+[1-9]\d{6,14}$/.test(normalizedContactNumber)) {
      return res.status(400).json({ success: false, message: 'A valid international contact number is required.' });
    }
    const normalizedGuestCount = normalizeGuestCount(guestCount);
    if (Number.isNaN(normalizedGuestCount)) {
      return res.status(400).json({ success: false, message: 'Guest count must be a positive whole number.' });
    }
    if (registerId && !validateRegisterId(registerId)) {
      return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
    }
    const validatedOrder = await validateOrderItems(items, { applyMenuOffers: !registerId });
    const normalizedTableNumber = String(tableNumber || '').trim().slice(0, 30);
    const requestedTables = getTableNumbers(normalizedTableNumber);
    if (requestedTables.length) {
      const reservedTables = await getReservedTableNumbers();
      const unavailableTable = requestedTables.find((number) => reservedTables.has(number));
      if (unavailableTable) {
        return res.status(409).json({
          success: false,
          message: `Table ${unavailableTable} is already reserved. Choose another available table.`,
        });
      }
    }

    const order = await Order.create({
      customerName: String(customerName || 'Guest').trim() || 'Guest',
      customerEmail: normalizedEmail,
      contactNumber: normalizedContactNumber,
      tableNumber: normalizedTableNumber,
      tableReservationUpdatedAt: requestedTables.length ? new Date() : null,
      guestCount: normalizedGuestCount,
      ...validatedOrder,
      status: 'placed',
      ...(registerId ? { registerId } : {}),
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: order,
    });
  } catch (error) {
    return res.status(error.statusCode || 400).json({ success: false, message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const {
      status,
      items = [],
      customerName,
      customerEmail,
      contactNumber,
      tableNumber,
      guestCount,
      registerId,
      paymentStatus,
      paymentMethod,
      paymentSplits,
    } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (Array.isArray(items) && items.length > 0) {
      const normalizedItems = normalizeOrderItems(items);
      order.items = normalizedItems;
      order.totalAmount = normalizedItems.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      );
    }

    if (customerName) {
      order.customerName = String(customerName).trim() || 'Guest';
    }

    if (customerEmail !== undefined) {
      const normalizedEmail = String(customerEmail || '').trim().toLowerCase();
      if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ success: false, message: 'A valid email address is required.' });
      }
      order.customerEmail = normalizedEmail;
    }

    if (contactNumber !== undefined) {
      const normalizedContactNumber = String(contactNumber || '').replace(/[\s()-]/g, '');
      if (normalizedContactNumber && !/^\+[1-9]\d{6,14}$/.test(normalizedContactNumber)) {
        return res.status(400).json({ success: false, message: 'A valid international contact number is required.' });
      }
      order.contactNumber = normalizedContactNumber;
    }

    if (tableNumber !== undefined) {
      if (typeof tableNumber !== 'string' || tableNumber.trim().length > 30) {
        return res.status(400).json({ success: false, message: 'Table number must be a string of 30 characters or fewer.' });
      }
      const normalizedTableNumber = tableNumber.trim();
      const requestedTables = getTableNumbers(normalizedTableNumber);
      if (requestedTables.length) {
        const reservedTables = await getReservedTableNumbers(order._id);
        const unavailableTable = requestedTables.find((number) => reservedTables.has(number));
        if (unavailableTable) {
          return res.status(409).json({
            success: false,
            message: `Table ${unavailableTable} is already reserved. Choose another available table.`,
          });
        }
      }
      order.tableNumber = normalizedTableNumber;
      order.tableReservationUpdatedAt = new Date();
      order.tableReservationAssignedAt = getTableNumbers(normalizedTableNumber).length
        ? new Date()
        : null;
      order.tableReservationReleasedAt = null;
    }

    if (guestCount !== undefined) {
      const normalizedGuestCount = normalizeGuestCount(guestCount);
      if (Number.isNaN(normalizedGuestCount)) {
        return res.status(400).json({ success: false, message: 'Guest count must be a positive whole number.' });
      }
      order.guestCount = normalizedGuestCount;
    }

    if (status) {
      order.status = status;
    }

    if (registerId !== undefined) {
      if (registerId !== null && !validateRegisterId(registerId)) {
        return res.status(400).json({ success: false, message: 'A valid register ID is required.' });
      }
      order.registerId = registerId || null;
    }

    if (paymentMethod !== undefined) {
      if (!paymentMethods.has(paymentMethod) && paymentMethod !== 'split') {
        return res.status(400).json({ success: false, message: 'A valid payment method is required.' });
      }
      order.paymentMethod = paymentMethod;
    }

    if (paymentSplits !== undefined) {
      if (!Array.isArray(paymentSplits)) {
        return res.status(400).json({ success: false, message: 'Payment splits must be an array.' });
      }
      const normalizedPaymentSplits = paymentSplits.map((split) => ({
        paymentMethod: split && split.paymentMethod,
        amount: Number(split && split.amount),
      }));
      if (normalizedPaymentSplits.some((split) => (
        !paymentMethods.has(split.paymentMethod)
        || !Number.isFinite(split.amount)
        || split.amount <= 0
        || Math.abs(split.amount * 100 - Math.round(split.amount * 100)) > 1e-8
      ))) {
        return res.status(400).json({ success: false, message: 'Payment splits must use valid methods and positive amounts with up to two decimals.' });
      }
      order.paymentSplits = normalizedPaymentSplits;
    }

    if (paymentMethod === 'split') {
      const paymentTotalCents = order.paymentSplits.reduce(
        (sum, split) => sum + Math.round(split.amount * 100),
        0
      );
      if (
        order.paymentSplits.length < 2
        || paymentTotalCents !== Math.round(order.totalAmount * 100)
      ) {
        return res.status(400).json({ success: false, message: 'Split payment amounts must equal the order total.' });
      }
    }

    if (paymentStatus !== undefined) {
      if (!['unpaid', 'paid'].includes(paymentStatus)) {
        return res.status(400).json({ success: false, message: 'A valid payment status is required.' });
      }
      order.paymentStatus = paymentStatus;
      order.settledAt = paymentStatus === 'paid' ? new Date() : null;
    }

    if (paymentStatus === 'paid' && !order.paymentMethod) {
      return res.status(400).json({ success: false, message: 'A payment method is required for a paid order.' });
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Order updated successfully.',
      data: order,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
