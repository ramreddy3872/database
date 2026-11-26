const express = require('express');
const {
  getAllOrders,
  createOrder,
  updateOrderStatus,
} = require('../controllers/orderController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllOrders);
router.post('/', createOrder);
router.patch('/:id/status', updateOrderStatus);

module.exports = router;
