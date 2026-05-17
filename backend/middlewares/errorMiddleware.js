const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  
  res.status(statusCode);
  res.json({
    message: err.message,
    stack: env.NODE_ENV === 'production' ? null : err.stack,
  });
};

module.exports = { errorHandler };
