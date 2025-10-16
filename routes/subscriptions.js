const express = require('express');
const Hospital = require('../models/Hospital');
const auth = require('../middleware/auth');

const router = express.Router();

// Get subscription status
router.get('/status', auth, async (req, res) => {
  try {
    if (req.user.role !== 'hospital') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const hospital = await Hospital.findOne({ user: req.user.userId });
    if (!hospital) {
      return res.status(404).json({ message: 'Hospital profile not found' });
    }

    res.json({
      subscription: hospital.subscription,
      isActive: hospital.subscription.isActive && 
                hospital.subscription.endDate > new Date()
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Subscribe to service
router.post('/subscribe', auth, async (req, res) => {
  try {
    if (req.user.role !== 'hospital') {
      return res.status(403).json({ message: 'Only hospitals can subscribe' });
    }

    const hospital = await Hospital.findOne({ user: req.user.userId });
    if (!hospital) {
      return res.status(404).json({ message: 'Hospital profile not found' });
    }

    // In a real app, integrate with M-Pesa or other payment gateway
    // For now, we'll simulate successful payment
    const startDate = new Date();
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1); // 1 month subscription

    hospital.subscription = {
      isActive: true,
      startDate,
      endDate,
      plan: 'basic'
    };

    await hospital.save();

    res.json({
      message: 'Subscription activated successfully',
      subscription: hospital.subscription,
      amount: 5000,
      currency: 'KES'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Cancel subscription
router.post('/cancel', auth, async (req, res) => {
  try {
    if (req.user.role !== 'hospital') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const hospital = await Hospital.findOne({ user: req.user.userId });
    if (!hospital) {
      return res.status(404).json({ message: 'Hospital profile not found' });
    }

    hospital.subscription.isActive = false;
    await hospital.save();

    res.json({ message: 'Subscription cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;