const express = require('express');
const router = express.Router();
const multer = require('multer');
const env = require('../config/env');
const upload = multer({ dest: env.UPLOAD_DIR });
const { createQuestion, getQuestionsByTestAdmin, getQuestionsForAttempt, uploadQuestions } = require('../controllers/questionController');
const { protectAdmin, protectCandidate } = require('../middlewares/authMiddleware');
const rateLimit = require('express-rate-limit');

const attemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5,
  message: 'Too many question fetch attempts, please try again later.',
});

router.route('/')
  .post(protectAdmin, createQuestion);

router.post('/admin/upload', protectAdmin, upload.single('file'), uploadQuestions);

router.get('/admin/test/:testId', protectAdmin, getQuestionsByTestAdmin);
router.get('/attempt/:testId', protectCandidate, attemptLimiter, getQuestionsForAttempt);

module.exports = router;
