const express = require('express');
const { body, validationResult } = require('express-validator');
const Hospital = require('../models/Hospital');
const Review = require('../models/Review');
const auth = require('../middleware/auth');

const router = express.Router();

// Get all hospitals with filtering and search
router.get('/', async (req, res) => {
  try {
    const {
      search,
      county,
      level,
      specialty,
      insurance,
      page = 1,
      limit = 10,
      sortBy = 'rating.average'
    } = req.query;

    const query = { 'subscription.isActive': true };

    // Search by name or location
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'location.county': { $regex: search, $options: 'i' } },
        { 'location.town': { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by county
    if (county) {
      query['location.county'] = county;
    }

    // Filter by level
    if (level) {
      query.level = level;
    }

    // Filter by specialty
    if (specialty) {
      query.specialties = { $in: [specialty] };
    }

    // Filter by insurance
    if (insurance) {
      if (insurance === 'nhif') query['medicalInsurance.nhif'] = true;
      if (insurance === 'sha') query['medicalInsurance.sha'] = true;
    }

    const hospitals = await Hospital.find(query)
      .populate('user', 'name email')
      .sort({ [sortBy]: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-user.password');

    const total = await Hospital.countDocuments(query);

    res.json({
      hospitals,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single hospital
router.get('/:id', async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id)
      .populate('user', 'name email phone');

    if (!hospital) {
      return res.status(404).json({ message: 'Hospital not found' });
    }

    res.json(hospital);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create hospital profile (hospital users only)
router.post('/', auth, [
  body('name').notEmpty().withMessage('Hospital name is required'),
  body('level').isIn(['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6']).withMessage('Valid level is required'),
  body('location.county').notEmpty().withMessage('County is required'),
  body('location.town').notEmpty().withMessage('Town is required'),
  body('contact.phone').notEmpty().withMessage('Phone is required'),
  body('contact.email').isEmail().withMessage('Valid email is required'),
  body('specialties').isArray({ min: 1 }).withMessage('At least one specialty is required')
], async (req, res) => {
  try {
    // Check if user is hospital
    if (req.user.role !== 'hospital') {
      return res.status(403).json({ message: 'Only hospitals can create hospital profiles' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if hospital already exists for this user
    const existingHospital = await Hospital.findOne({ user: req.user.userId });
    if (existingHospital) {
      return res.status(400).json({ message: 'Hospital profile already exists' });
    }

    const hospital = new Hospital({
      ...req.body,
      user: req.user.userId
    });

    await hospital.save();
    await hospital.populate('user', 'name email phone');

    res.status(201).json(hospital);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update hospital profile
router.put('/:id', auth, async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({ message: 'Hospital not found' });
    }

    // Check if user owns this hospital
    if (hospital.user.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const updatedHospital = await Hospital.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('user', 'name email phone');

    res.json(updatedHospital);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get hospital by user ID (for hospital dashboard)
router.get('/user/profile', auth, async (req, res) => {
  try {
    if (req.user.role !== 'hospital') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const hospital = await Hospital.findOne({ user: req.user.userId })
      .populate('user', 'name email phone');

    if (!hospital) {
      return res.status(404).json({ message: 'Hospital profile not found' });
    }

    res.json(hospital);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;