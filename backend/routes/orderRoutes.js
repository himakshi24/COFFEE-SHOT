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
 *               status:
 *                 type: string
 *                 enum: [cart, placed, preparing, completed]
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
 *         description: Order placed successfully; item prices are resolved from the menu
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
 *                 enum: [cart, placed, preparing, completed]
 *               customerName:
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
const { protect, adminOnly } = require('../middleware/authMiddleware');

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

router.post('/', async (req, res) => {
  try {
    const { items = [], customerName = 'Guest' } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one menu item is required to create an order.',
      });
    }

    const itemIds = items.map((item) => String(item && (item.itemId || item.id || item._id) || ''));
    if (itemIds.some((itemId) => !itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Every order item must reference a menu item.',
      });
    }

    const menuItems = await MenuItem.find({ _id: { $in: [...new Set(itemIds)] } });
    const menuItemsById = new Map(menuItems.map((item) => [String(item._id), item]));
    const missingItemId = itemIds.find((itemId) => !menuItemsById.has(itemId));
    if (missingItemId) {
      return res.status(404).json({
        success: false,
        message: 'One or more menu items were not found.',
      });
    }

    const normalizedItems = items.map((item, index) => {
      const menuItem = menuItemsById.get(itemIds[index]);
      const quantity = Number(item.quantity);
      const price = Number(menuItem.price);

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
      };
    });
    const totalAmount = normalizedItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );

    const order = await Order.create({
      customerName: String(customerName || 'Guest').trim() || 'Guest',
      items: normalizedItems,
      totalAmount,
      status: 'placed',
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      data: order,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { status, items = [], customerName } = req.body;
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

    if (status) {
      order.status = status;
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
