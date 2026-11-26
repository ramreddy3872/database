const express = require('express');
const {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllProducts);
router.post('/', requireRoles('admin', 'manager', 'staff'), createProduct);
router.put('/:id', requireRoles('admin', 'manager', 'staff'), updateProduct);
router.delete('/:id', requireRoles('admin', 'manager'), deleteProduct);

module.exports = router;
