const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const bcrypt = require('bcrypt');
const env = require('../config/env');

const authAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // =========================================================================
    // TEMP_REVIEW_MODE: TEMPORARY PASSWORDLESS ADMIN LOGIN FOR DEMO/REVIEW ONLY
    // To restore production secure login, change this flag to false.
    // =========================================================================
    const TEMP_REVIEW_MODE = true;

    let isAuthorized = false;
    if (TEMP_REVIEW_MODE) {
      // Passwordless: allow if user exists and email matches env-configured admin email
      const isConfiguredAdmin = email && env.ADMIN_EMAIL && email.toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
      isAuthorized = user && isConfiguredAdmin;
    } else {
      // Production secure: verify password via bcrypt comparison
      isAuthorized = user && (await bcrypt.compare(password, user.password));
    }

    if (isAuthorized) {
      res.json({
        _id: user._id,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401);
      throw new Error(TEMP_REVIEW_MODE ? 'Invalid or unauthorized admin email' : 'Invalid email or password');
    }
  } catch (error) {
    next(error);
  }
};

const registerAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const userExists = await User.findOne({ email });

    if (userExists) {
      res.status(400);
      throw new Error('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      email,
      password: passwordHash,
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400);
      throw new Error('Invalid user data');
    }
  } catch(error) {
    next(error);
  }
};

module.exports = { authAdmin, registerAdmin };
