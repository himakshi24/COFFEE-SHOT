const mongoose = require('mongoose');

const eventReviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    customer: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    adminReply: {
      type: String,
      default: '',
      trim: true,
    },
    adminReplyAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EventReview', eventReviewSchema);
