const express = require('express');
const { body, validationResult } = require('express-validator');
const Review = require('../models/Review');
const Hospital = require('../models/Hospital');
const auth = require('../middleware/auth');

const router = express.Router();

// Get reviews for a hospital
router.get('/hospital/:hospitalId', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const reviews = await Review.find({ hospital: req.params.hospitalId })
      .populate('patient', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Review.countDocuments({ hospital: req.params.hospitalId });

    res.json({
      reviews,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create review (patients only)
router.post('/', auth, [
  body('hospital').notEmpty().withMessage('Hospital ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').isLength({ min: 10, max: 500 }).withMessage('Comment must be between 10 and 500 characters'),
  body('visitDate').isISO8601().withMessage('Valid visit date is required')
], async (req, res) => {
  try {
    // Check if user is patient
    if (req.user.role !== 'patient') {
      return res.status(403).json({ message: 'Only patients can create reviews' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { hospital, rating, comment, categories, visitDate, recommended } = req.body;

    // Check if hospital exists
    const hospitalExists = await Hospital.findById(hospital);
    if (!hospitalExists) {
      return res.status(404).json({ message: 'Hospital not found' });
    }

    // Check if user already reviewed this hospital
    const existingReview = await Review.findOne({
      hospital,
      patient: req.user.userId
    });

    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this hospital' });
    }

    // Create review
    const review = new Review({
      hospital,
      patient: req.user.userId,
      rating,
      comment,
      categories,
      visitDate,
      recommended
    });

    await review.save();

    // Update hospital rating
    const reviews = await Review.find({ hospital });
    const averageRating = reviews.reduce((sum, rev) => sum + rev.rating, 0) / reviews.length;

    await Hospital.findByIdAndUpdate(hospital, {
      'rating.average': averageRating,
      'rating.count': reviews.length
    });

    await review.populate('patient', 'name');
    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update review
router.put('/:id', auth, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns this review
    if (review.patient.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedReview = await Review.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('patient', 'name');

    // Recalculate hospital rating
    const reviews = await Review.find({ hospital: review.hospital });
    const averageRating = reviews.reduce((sum, rev) => sum + rev.rating, 0) / reviews.length;

    await Hospital.findByIdAndUpdate(review.hospital, {
      'rating.average': averageRating,
      'rating.count': reviews.length
    });

    res.json(updatedReview);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user owns this review
    if (review.patient.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    await Review.findByIdAndDelete(req.params.id);

    // Recalculate hospital rating
    const reviews = await Review.find({ hospital: review.hospital });
    const averageRating = reviews.length > 0 
      ? reviews.reduce((sum, rev) => sum + rev.rating, 0) / reviews.length 
      : 0;

    await Hospital.findByIdAndUpdate(review.hospital, {
      'rating.average': averageRating,
      'rating.count': reviews.length
    });

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;