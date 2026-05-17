const Role = require('../models/Role');
const Test = require('../models/Test');

exports.getRoles = async (req, res) => {
  try {
    const roles = await Role.find().sort({ createdAt: -1 });
    res.json(roles);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createRole = async (req, res) => {
  try {
    const { name } = req.body;
    const existing = await Role.findOne({ name: name.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ message: 'Role already exists' });
    }
    const role = await Role.create({ name });
    res.status(201).json(role);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

exports.updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    // Check if another role with this name exists
    const existing = await Role.findOne({ name: name.toLowerCase().trim(), _id: { $ne: id } });
    if (existing) {
      return res.status(400).json({ message: 'Another role with this name already exists' });
    }

    const role = await Role.findByIdAndUpdate(id, { name }, { new: true, runValidators: true });
    if (!role) {
      return res.status(404).json({ message: 'Role not found' });
    }
    res.json(role);
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

exports.deleteRole = async (req, res) => {
  try {
    const { id } = req.params;
    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ message: 'Role not found' });
    }

    // Check if role is used in any test
    const inUse = await Test.exists({ role: role.name });
    if (inUse) {
      return res.status(400).json({ message: 'Role is currently in use by a test and cannot be deleted.' });
    }

    await Role.findByIdAndDelete(id);
    res.json({ message: 'Role deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};
