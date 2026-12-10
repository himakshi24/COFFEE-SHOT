const mongoose = require('mongoose');

const cafeDetailsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'coffee-shot-main',
    },
    cafeName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: 'Coffee Shot',
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
      default: '44H7+QRV, Sakkardara Police Chowki Rd, Anand Nagar, Azamshah Layout, Nagpur, Maharashtra 440024',
    },
    mapUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      match: [/^$|^https?:\/\/.+/i, 'Map URL must start with http:// or https://.'],
      default: '',
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
      default: '+91 7887824028',
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid contact email address.'],
      default: 'pjadhavjadhav9@gmail.com',
    },
    openingHours: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      default: 'Monday - Sunday\n08:00 AM to 11:00 PM',
    },
    franchiseMessage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
      default: 'We are open to add more new franchise partners and grow the Coffee Shot experience in new neighborhoods.',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CafeDetails', cafeDetailsSchema);
