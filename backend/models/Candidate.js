const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  role: {
    type: String,
    lowercase: true,
    trim: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
  },
  tokenExpiresAt: {
    type: Date,
    required: true,
  },
  assignedTests: [{
    testId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Test'
    },
    inviteSentAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date
    }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Candidate', candidateSchema);
