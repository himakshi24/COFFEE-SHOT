const express = require('express');
const router = express.Router();
const Offer = require('../models/Offer');
const MenuItem = require('../models/MenuItem');
const OfferBannerPhoto = require('../models/OfferBannerPhoto');
const { parseImageDataUrl } = require('../utils/imageDataUrl');
const { protect, adminOnly } = require('../middleware/authMiddleware');

/**
 * @openapi
 * /api/offers:
 *   get:
 *     summary: Get all offers
 *     responses:
 *       200:
 *         description: List of offers
 *   post:
 *     summary: Create an offer (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - discountPercent
 *               - validUntil
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               discountPercent:
 *                 type: number
 *               validUntil:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Offer created
 * /api/offers/{id}/banner-photo:
 *   get:
 *     summary: Get the uploaded banner photo for an offer
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner photo image
 *   put:
 *     summary: Upload or replace an offer banner photo (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - dataUrl
 *             properties:
 *               dataUrl:
 *                 type: string
 *                 description: Base64 data URL for a JPG, PNG, or WebP image up to 1 MB
 *     responses:
 *       200:
 *         description: Banner photo saved
 *   delete:
 *     summary: Remove the uploaded offer banner photo (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Banner photo removed
 */
router.get('/', async (req, res) => {
  try {
    const offers = await Offer.find()
      .populate('menuItemId', 'name category price image description rating time isAvailable')
      .sort({ createdAt: -1 });
    const uploadedPhotos = await OfferBannerPhoto.find({
      offerId: { $in: offers.map((offer) => offer._id) },
    }).select('offerId updatedAt');
    const uploadedPhotoVersions = new Map(
      uploadedPhotos.map((photo) => [String(photo.offerId), photo.updatedAt.getTime()])
    );

    res.status(200).json({
      success: true,
      data: offers.map((offer) => ({
        ...offer.toObject(),
        hasBannerPhoto: uploadedPhotoVersions.has(String(offer._id)),
        bannerPhotoVersion: uploadedPhotoVersions.get(String(offer._id)) || null,
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id/banner-photo', async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    const photo = await OfferBannerPhoto.findOne({ offerId: offer._id });
    if (!photo) {
      return res.status(404).json({ success: false, message: 'Offer banner photo not found.' });
    }

    res.set('Content-Type', photo.contentType);
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    res.send(photo.data);
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id/banner-photo', protect, adminOnly, async (req, res) => {
  try {
    let photoData;
    try {
      photoData = parseImageDataUrl(req.body.dataUrl);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    const photo = await OfferBannerPhoto.findOneAndUpdate(
      { offerId: offer._id },
      { offerId: offer._id, ...photoData },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Offer banner photo saved.',
      data: { bannerPhotoVersion: photo.updatedAt.getTime() },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/:id/banner-photo', protect, adminOnly, async (req, res) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    const photo = await OfferBannerPhoto.findOneAndDelete({ offerId: offer._id });
    if (!photo) {
      return res.status(404).json({ success: false, message: 'Offer banner photo not found.' });
    }

    res.status(200).json({ success: true, message: 'Offer banner photo removed.' });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post('/', protect, adminOnly, async (req, res) => {
  try {
    if (req.body.menuItemId && !await MenuItem.exists({ _id: req.body.menuItemId })) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }

    const offer = await Offer.create(req.body);
    if (offer.menuItemId) {
      await Offer.updateMany(
        { _id: { $ne: offer._id }, menuItemId: offer.menuItemId },
        { $set: { menuItemId: null } }
      );
    }
    res.status(201).json({ success: true, message: 'Offer created.', data: offer });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    if (req.body.menuItemId && !await MenuItem.exists({ _id: req.body.menuItemId })) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }

    const offer = await Offer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    if (offer.menuItemId) {
      await Offer.updateMany(
        { _id: { $ne: offer._id }, menuItemId: offer.menuItemId },
        { $set: { menuItemId: null } }
      );
    }

    return res.status(200).json({ success: true, message: 'Offer updated.', data: offer });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const offer = await Offer.findByIdAndDelete(req.params.id);

    if (!offer) {
      return res.status(404).json({ success: false, message: 'Offer not found.' });
    }

    return res.status(200).json({ success: true, message: 'Offer deleted.' });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
