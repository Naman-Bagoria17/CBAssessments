const mongoose = require('mongoose');

const testTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Test type name is required'],
    unique: true,
    lowercase: true,
    trim: true,
  }
}, { timestamps: true });

module.exports = mongoose.model('TestType', testTypeSchema);
