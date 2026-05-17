const express = require('express');
const router = express.Router();
const { getTestTypes, createTestType, updateTestType, deleteTestType } = require('../controllers/testTypeController');
const { protectAdmin } = require('../middlewares/authMiddleware');

router.get('/', protectAdmin, getTestTypes);
router.post('/', protectAdmin, createTestType);
router.put('/:id', protectAdmin, updateTestType);
router.delete('/:id', protectAdmin, deleteTestType);

module.exports = router;
