const express = require('express');
const router = express.Router();
const multer = require('multer');
const env = require('../config/env');
const upload = multer({ dest: env.UPLOAD_DIR });
const { uploadCandidates, getCandidates, verifyToken } = require('../controllers/candidateController');
const { protectAdmin } = require('../middlewares/authMiddleware');
const rateLimit = require('express-rate-limit');

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many verification attempts, please try again later',
});

router.route('/')
  .get(protectAdmin, getCandidates);

router.post('/upload', protectAdmin, upload.single('file'), uploadCandidates);
router.post('/verify', verifyLimiter, verifyToken);

module.exports = router;
