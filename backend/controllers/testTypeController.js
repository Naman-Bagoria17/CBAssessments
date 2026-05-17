const TestType = require('../models/TestType');
const Test = require('../models/Test');

exports.getTestTypes = async (req, res) => {
  try {
    const testTypes = await TestType.find().sort({ createdAt: -1 });
    res.json(testTypes);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createTestType = async (req, res) => {
  try {
    const { name } = req.body;
    const existing = await TestType.findOne({ name: name.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ message: 'Test type already exists' });
    }
    const testType = await TestType.create({ name });
    res.status(201).json(testType);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

exports.updateTestType = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const existing = await TestType.findOne({ name: name.toLowerCase().trim(), _id: { $ne: id } });
    if (existing) {
      return res.status(400).json({ message: 'Another test type with this name already exists' });
    }

    const testType = await TestType.findByIdAndUpdate(id, { name }, { new: true, runValidators: true });
    if (!testType) {
      return res.status(404).json({ message: 'Test type not found' });
    }
    res.json(testType);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

exports.deleteTestType = async (req, res) => {
  try {
    const { id } = req.params;
    const testType = await TestType.findById(id);
    if (!testType) {
      return res.status(404).json({ message: 'Test type not found' });
    }

    // Check if test type is used in any test
    const inUse = await Test.exists({ type: testType.name });
    if (inUse) {
      return res.status(400).json({ message: 'Test type is currently in use by a test and cannot be deleted.' });
    }

    await TestType.findByIdAndDelete(id);
    res.json({ message: 'Test type deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
