const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    trim: true,
  },
  order: {
    type: Number,
    default: 0,
  }
}, { _id: false });

const testSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  durationMinutes: {
    type: Number,
    required: true,
  },
  sections: {
    type: [sectionSchema],
    default: [],
  },
  role: {
    type: String,
    lowercase: true,
    trim: true,
  },
  deadlineValue: {
    type: Number,
    required: true,
    min: [1, 'Deadline value must be at least 1']
  },
  deadlineUnit: {
    type: String,
    required: true,
    enum: {
      values: ['hours', 'days'],
      message: '{VALUE} is not a valid deadline unit'
    }
  },
  isResultReleased: {
    type: Boolean,
    default: false,
  }
}, { timestamps: true });

module.exports = mongoose.model('Test', testSchema);
