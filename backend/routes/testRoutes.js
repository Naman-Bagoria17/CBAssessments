const express = require('express');
const router = express.Router();
const { createTest, getTests, getTestById, updateTestResultFlag } = require('../controllers/testController');
const { protectAdmin, protectCandidate } = require('../middlewares/authMiddleware');

router.route('/')
  .get(protectAdmin, getTests)
  .post(protectAdmin, createTest);

router.route('/:id')
  .get(protectAdmin, getTestById)
  .put(protectAdmin, updateTestResultFlag);

router.get('/candidate/:id', protectCandidate, getTestById);

module.exports = router;
