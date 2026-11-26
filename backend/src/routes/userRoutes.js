const express = require('express');
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { authenticateToken, requireRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getAllUsers);
router.get('/:id', getUserById);
router.post('/', requireRoles('admin', 'manager'), createUser);
router.put('/:id', requireRoles('admin', 'manager'), updateUser);
router.delete('/:id', requireRoles('admin', 'manager'), deleteUser);

module.exports = router;
