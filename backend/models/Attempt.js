const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true,
  },
  testId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Test',
    required: true,
  },
  sectionResults: [{
    type: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  }],
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  tabSwitches: {
    type: Number,
    default: 0,
  },
  autoSubmitted: {
    type: Boolean,
    default: false,
  },
  violationReason: {
    type: String,
    default: '',
  }
}, { timestamps: true });

// Prevent multiple attempts for the same candidate and test
attemptSchema.index({ candidateId: 1, testId: 1 }, { unique: true });

module.exports = mongoose.model('Attempt', attemptSchema);
