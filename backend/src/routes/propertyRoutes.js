const express = require('express');
const router = express.Router();
const {
  createProperty,
  getProperties,
  updateProperty,
  deleteProperty
} = require('../controllers/propertyController');
const { authenticate, authorize } = require('../middlewares/auth');

router.post('/', authenticate, authorize('admin'), createProperty);
router.get('/', authenticate, getProperties);
router.put('/:id', authenticate, authorize('admin'), updateProperty);
router.delete('/:id', authenticate, authorize('admin'), deleteProperty);

module.exports = router;