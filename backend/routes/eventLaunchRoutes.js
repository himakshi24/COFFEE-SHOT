/**
 * @openapi
 * /api/event-launch-requests:
 *   get:
 *     summary: Get all event launch requests (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Event launch requests list
 *   post:
 *     summary: Submit an event launch request
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - hostName
 *               - email
 *               - phone
 *               - title
 *               - description
 *               - date
 *               - time
 *               - location
 *             properties:
 *               hostName:
 *                 type: string
 *               email:
 *                 type: string
 *               phone:
 *                 type: string
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               date:
 *                 type: string
 *               time:
 *                 type: string
 *               location:
 *                 type: string
 *               expectedGuests:
 *                 type: number
 *               photos:
 *                 type: array
 *                 maxItems: 5
 *                 items:
 *                   type: object
 *                   required:
 *                     - dataUrl
 *                   properties:
 *                     dataUrl:
 *                       type: string
 *                       description: Base64 data URL for a JPG, PNG, or WebP image up to 1 MB
 *     responses:
 *       201:
 *         description: Launch request created
 */
const express = require('express');
const router = express.Router();
const EventLaunchRequest = require('../models/EventLaunchRequest');
const Event = require('../models/Event');
const EventPhoto = require('../models/EventPhoto');
const { parseImageDataUrl } = require('../utils/imageDataUrl');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const MAX_EVENT_PHOTOS = 5;

const parseEventPhotos = (photos) => {
  if (photos === undefined) {
    return [];
  }

  if (!Array.isArray(photos) || photos.length > MAX_EVENT_PHOTOS) {
    throw new Error(`Add no more than ${MAX_EVENT_PHOTOS} event photos.`);
  }

  return photos.map((photo) => parseImageDataUrl(photo && photo.dataUrl));
};

router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const requests = await EventLaunchRequest.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/my', protect, async (req, res) => {
  try {
    const requests = await EventLaunchRequest.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const {
      hostName,
      email,
      phone,
      title,
      description,
      date,
      time,
      location,
      expectedGuests,
      photos,
    } = req.body;

    if (!hostName || !email || !phone || !title || !description || !date || !time || !location) {
      return res.status(400).json({
        success: false,
        message: 'All required event launch fields are required.',
      });
    }

    let parsedPhotos;
    try {
      parsedPhotos = parseEventPhotos(photos);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    const request = await EventLaunchRequest.create({
      userId: req.user._id,
      hostName,
      email,
      phone,
      title,
      description,
      date,
      time,
      location,
      expectedGuests: expectedGuests || 0,
      status: 'pending',
    });

    if (parsedPhotos.length) {
      await EventPhoto.insertMany(parsedPhotos.map((photo) => ({
        requestId: request._id,
        ...photo,
      })));
    }

    res.status(201).json({
      success: true,
      message: 'Event launch request sent to admin for approval.',
      data: request,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.patch('/:id/approve', protect, adminOnly, async (req, res) => {
  try {
    const request = await EventLaunchRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, message: 'Launch request not found.' });
    }

    if (request.status === 'approved') {
      return res.status(400).json({ success: false, message: 'This launch request is already approved.' });
    }

    const newEvent = await Event.create({
      title: request.title,
      description: request.description,
      date: new Date(`${request.date}T${request.time || '00:00:00'}`),
      location: request.location,
      image: '',
      isFeatured: true,
    });

    const photos = await EventPhoto.find({ requestId: request._id, eventId: null });
    if (photos.length) {
      await EventPhoto.updateMany(
        { requestId: request._id, eventId: null },
        { $set: { eventId: newEvent._id } }
      );
    }

    request.status = 'approved';
    request.adminNotes = req.body.adminNotes || 'Approved by admin';
    await request.save();

    res.status(200).json({
      success: true,
      message: 'Launch request approved and event created.',
      data: {
        request,
        event: newEvent,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.patch('/:id/reject', protect, adminOnly, async (req, res) => {
  try {
    const request = await EventLaunchRequest.findByIdAndUpdate(
      req.params.id,
      {
        status: 'rejected',
        adminNotes: req.body.adminNotes || 'Rejected by admin',
      },
      { new: true }
    );

    if (!request) {
      return res.status(404).json({ success: false, message: 'Launch request not found.' });
    }

    res.status(200).json({ success: true, message: 'Launch request rejected.', data: request });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
