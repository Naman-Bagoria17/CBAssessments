const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
const env = require('../config/env');

const initAdmin = async () => {
  try {
    const email = env.ADMIN_EMAIL;
    const password = env.ADMIN_PASSWORD;

    if (!email || !password) {
      console.log('ADMIN_EMAIL or ADMIN_PASSWORD not provided in .env. Skipping admin initialization.');
      return;
    }

    let user = await User.findOne({ email });
    if (!user) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      await User.create({ email, password: passwordHash, role: 'admin' });
      console.log(`Initial Admin user (${email}) created automatically from .env.`);
    } else {
      // If the admin exists but the password in .env changed, we can optionally update it.
      // For now, let's just make sure it exists.
      console.log(`Admin user (${email}) already exists.`);
    }
  } catch (err) {
    console.error('Failed to initialize admin:', err);
  }
};

module.exports = initAdmin;
