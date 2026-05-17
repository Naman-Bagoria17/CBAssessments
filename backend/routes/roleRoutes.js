const express = require('express');
const router = express.Router();
const { getRoles, createRole, updateRole, deleteRole } = require('../controllers/roleController');
const { protectAdmin } = require('../middlewares/authMiddleware');

router.get('/', protectAdmin, getRoles);
router.post('/', protectAdmin, createRole);
router.put('/:id', protectAdmin, updateRole);
router.delete('/:id', protectAdmin, deleteRole);

module.exports = router;
