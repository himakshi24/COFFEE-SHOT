const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    discountPercent: {
      type: Number,
      min: 1,
      max: 100,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    image: {
      type: String,
      default: '',
    },
  },
  { _id: false }
);

const paymentSplitSchema = new mongoose.Schema(
  {
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerName: {
      type: String,
      default: 'Guest',
      trim: true,
    },
    customerEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    contactNumber: {
      type: String,
      default: '',
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['cart', 'held', 'placed', 'preparing', 'ready', 'completed'],
      default: 'cart',
    },
    tableNumber: {
      type: String,
      default: '',
      trim: true,
    },
    tableReservationUpdatedAt: {
      type: Date,
      default: null,
    },
    tableReservationAssignedAt: {
      type: Date,
      default: null,
    },
    tableReservationReleasedAt: {
      type: Date,
      default: null,
    },
    guestCount: {
      type: Number,
      min: 1,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'split'],
      default: null,
    },
    paymentSplits: {
      type: [paymentSplitSchema],
      default: [],
    },
    settledAt: {
      type: Date,
      default: null,
    },
    registerId: {
      type: String,
      default: null,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
