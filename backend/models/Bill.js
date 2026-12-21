const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    invoiceNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    travelDate: {
      type: String, // YYYY-MM-DD for easy day-wise filtering
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },
    billTo: {
      type: String,
      default: '',
      trim: true,
    },
    vehicleNumber: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
    },
    captainId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    captainName: {
      type: String,
      required: true,
      trim: true,
    },
    items: {
      type: [billItemSchema],
      default: [],
    },
    tripDetails: {
      openingKm: { type: Number, default: 0 },
      closingKm: { type: Number, default: 0 },
      totalKm: { type: Number, default: 0 },
      pickUpTime: { type: String, default: '' },
      dropTime: { type: String, default: '' },
    },
    subTotal: {
      type: Number,
      default: 0,
    },
    gstAmount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['assigned', 'completed'],
      default: 'completed',
    },
    whatsappSent: {
      type: Boolean,
      default: false,
    },
    whatsappSentAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

billSchema.index({ travelDate: -1, createdAt: -1 });
billSchema.index({ captainId: 1, status: 1 });

module.exports = mongoose.model('Bill', billSchema);
