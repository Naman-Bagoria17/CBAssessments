const express = require('express');
const router = express.Router();
const { submitAttempt, getResultsByTestId } = require('../controllers/attemptController');
const { protectAdmin, protectCandidate } = require('../middlewares/authMiddleware');

router.post('/submit', protectCandidate, submitAttempt);
router.get('/results/:testId', protectAdmin, getResultsByTestId);

module.exports = router;
