const express = require('express');
const router = express.Router();
const CafeDetails = require('../models/CafeDetails');
const { protect, adminOnly } = require('../middleware/authMiddleware');

/**
 * @openapi
 * /api/cafe-details:
 *   get:
 *     summary: Get the public cafe and franchise details
 *     responses:
 *       200:
 *         description: Cafe details
 *   put:
 *     summary: Update cafe and franchise details (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - cafeName
 *               - address
 *               - phone
 *               - email
 *               - openingHours
 *               - franchiseMessage
 *             properties:
 *               cafeName:
 *                 type: string
 *               address:
 *                 type: string
 *               mapUrl:
 *                 type: string
 *               phone:
 *                 type: string
 *               email:
 *                 type: string
 *               openingHours:
 *                 type: string
 *               franchiseMessage:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cafe details updated
 */
const CAFE_DETAILS_ID = 'coffee-shot-main';
const EDITABLE_FIELDS = [
  'cafeName',
  'address',
  'mapUrl',
  'phone',
  'email',
  'openingHours',
  'franchiseMessage',
];

router.get('/', async (req, res) => {
  try {
    const details = await CafeDetails.findById(CAFE_DETAILS_ID)
      || new CafeDetails({ _id: CAFE_DETAILS_ID });
    res.status(200).json({ success: true, data: details });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/', protect, adminOnly, async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ success: false, message: 'Cafe details must be sent as a JSON object.' });
    }

    const updates = Object.fromEntries(
      EDITABLE_FIELDS
        .filter((field) => Object.prototype.hasOwnProperty.call(req.body, field))
        .map((field) => [field, req.body[field]])
    );
    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: 'Provide at least one cafe detail to update.' });
    }

    const details = await CafeDetails.findByIdAndUpdate(
      CAFE_DETAILS_ID,
      { $set: updates },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    res.status(200).json({
      success: true,
      message: 'Cafe details updated.',
      data: details,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
