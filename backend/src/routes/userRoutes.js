const express = require('express');
const router = express.Router();
const { getUsers, createUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middlewares/auth');

router.get('/', authenticate, authorize('admin'), getUsers);
router.post('/', authenticate, authorize('admin'), createUser);

module.exports = router;