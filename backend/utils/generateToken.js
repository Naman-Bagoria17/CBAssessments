const jwt = require('jsonwebtoken');
const env = require('../config/env');

const generateToken = (id) => {
  return jwt.sign({ id }, env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

const generateCandidateToken = (id) => {
  return jwt.sign({ id }, env.JWT_SECRET, {
    expiresIn: '4h', // Shorter expiry for candidate test session
  });
};

module.exports = { generateToken, generateCandidateToken };
