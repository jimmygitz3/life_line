const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  level: {
    type: String,
    enum: ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6'],
    required: true
  },
  location: {
    county: {
      type: String,
      required: true
    },
    town: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true
    }
  },
  contact: {
    phone: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    website: {
      type: String,
      default: ''
    }
  },
  medicalInsurance: {
    nhif: {
      type: Boolean,
      default: false
    },
    sha: {
      type: Boolean,
      default: false
    },
    privateInsurance: [{
      name: String,
      accepted: Boolean
    }]
  },
  specialties: [{
    type: String,
    required: true
  }],
  services: [{
    type: String
  }],
  operatingHours: {
    weekdays: {
      open: String,
      close: String
    },
    weekends: {
      open: String,
      close: String
    },
    emergency24h: {
      type: Boolean,
      default: false
    }
  },
  images: [{
    type: String
  }],
  description: {
    type: String,
    maxlength: 1000
  },
  verified: {
    type: Boolean,
    default: false
  },
  subscription: {
    isActive: {
      type: Boolean,
      default: false
    },
    startDate: Date,
    endDate: Date,
    plan: {
      type: String,
      enum: ['basic'],
      default: 'basic'
    }
  },
  rating: {
    average: {
      type: Number,
      default: 0
    },
    count: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Hospital', hospitalSchema);