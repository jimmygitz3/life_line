const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  hospital: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: true
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    maxlength: 500
  },
  categories: {
    cleanliness: {
      type: Number,
      min: 1,
      max: 5
    },
    staff: {
      type: Number,
      min: 1,
      max: 5
    },
    facilities: {
      type: Number,
      min: 1,
      max: 5
    },
    waitTime: {
      type: Number,
      min: 1,
      max: 5
    }
  },
  visitDate: {
    type: Date,
    required: true
  },
  recommended: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Prevent duplicate reviews from same patient for same hospital
reviewSchema.index({ hospital: 1, patient: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);