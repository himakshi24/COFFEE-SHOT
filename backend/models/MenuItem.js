const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: '',
    },
    time: {
      type: String,
      default: '15 min',
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    recommended: {
      type: Boolean,
      default: false,
    },
    vegetarian: {
      type: Boolean,
      default: true,
    },
    offer: {
      type: String,
      default: 'deal-of-the-day',
    },
    collection: {
      type: String,
      default: 'new-to-you',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true, suppressReservedKeysWarning: true }
);

module.exports = mongoose.model('MenuItem', menuItemSchema);
