const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide medicine name'],
      trim: true,
    },
    companyName: {
      type: String,
      required: [true, 'Please provide manufacturing company name'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Please provide category'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    batchNumber: {
      type: String,
      required: [true, 'Please provide batch number'],
      unique: true,
      trim: true,
    },
    expiryDate: {
      type: Date,
      required: [true, 'Please provide expiry date'],
    },
    price: {
      type: Number,
      required: [true, 'Please provide price'],
      min: [0, 'Price cannot be negative'],
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Please provide stock quantity'],
      min: [0, 'Stock quantity cannot be negative'],
      default: 0,
    },
    unit: {
      type: String,
      enum: ['strip', 'bottle', 'box', 'tablet'],
      required: [true, 'Please specify unit (strip, bottle, box, tablet)'],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Automatic availability update before save based on stockQuantity
medicineSchema.pre('save', function (next) {
  this.isAvailable = this.stockQuantity > 0;
  next();
});

const Medicine = mongoose.model('Medicine', medicineSchema);
module.exports = Medicine;
