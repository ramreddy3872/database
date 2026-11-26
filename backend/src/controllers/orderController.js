const crypto = require('crypto');
const { pool } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const {
  parsePositiveInt,
  sanitizeString,
  VALID_ORDER_STATUSES,
} = require('../utils/validators');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

async function getAllOrders(req, res, next) {
  try {
    const search = sanitizeString(req.query.search, 120);
    const status = sanitizeString(req.query.status, 20).toLowerCase();

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(o.order_number LIKE ? OR u.name LIKE ? OR u.email LIKE ? OR p.name LIKE ? OR p.sku LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    if (status && VALID_ORDER_STATUSES.has(status)) {
      conditions.push('o.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [orders] = await pool.execute(
      `SELECT
         o.id,
         o.order_number,
         o.user_id,
         u.name AS customer_name,
         u.email AS customer_email,
         o.product_id,
         p.name AS product_name,
         p.sku AS product_sku,
         p.category AS product_category,
         o.quantity,
         o.unit_price,
         o.total_amount,
         o.status,
         o.notes,
         o.created_at,
         o.updated_at
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       INNER JOIN products p ON o.product_id = p.id
       ${whereClause}
       ORDER BY o.created_at DESC, o.id DESC`,
      params
    );

    return res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
}

async function createOrder(req, res, next) {
  let connection;
  try {
    const userId = parsePositiveInt(req.body.user_id) || req.user.id;
    const productId = parsePositiveInt(req.body.product_id);
    const quantity = parsePositiveInt(req.body.quantity);
    const status = sanitizeString(req.body.status, 20).toLowerCase() || 'pending';
    const notes = sanitizeString(req.body.notes, 255) || null;

    if (!productId) {
      throw new AppError('A valid product_id is required.', 400);
    }
    if (!quantity) {
      throw new AppError('Order quantity must be a positive integer.', 400);
    }
    if (!VALID_ORDER_STATUSES.has(status)) {
      throw new AppError('Invalid order status.', 400);
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [userRows] = await connection.execute(
      'SELECT id, status FROM users WHERE id = ?',
      [userId]
    );
    if (userRows.length === 0) {
      throw new AppError('Selected user does not exist.', 404);
    }
    if (userRows[0].status !== 'active') {
      throw new AppError('Cannot place order for an inactive user.', 400);
    }

    const [productRows] = await connection.execute(
      'SELECT id, name, price, stock, status FROM products WHERE id = ? FOR UPDATE',
      [productId]
    );
    if (productRows.length === 0) {
      throw new AppError('Selected product does not exist.', 404);
    }

    const product = productRows[0];
    if (product.status !== 'active') {
      throw new AppError('Cannot order an archived product.', 400);
    }
    if (product.stock < quantity) {
      throw new AppError(
        `Insufficient stock for ${product.name}. Available: ${product.stock}, requested: ${quantity}.`,
        400
      );
    }

    const unitPrice = Number(product.price);
    const totalAmount = Number((unitPrice * quantity).toFixed(2));
    const orderNumber = generateOrderNumber();

    await connection.execute('UPDATE products SET stock = stock - ? WHERE id = ?', [
      quantity,
      productId,
    ]);

    const [insertResult] = await connection.execute(
      `INSERT INTO orders (order_number, user_id, product_id, quantity, unit_price, total_amount, status, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [orderNumber, userId, productId, quantity, unitPrice, totalAmount, status, notes]
    );

    await connection.commit();

    const [createdRows] = await pool.execute(
      `SELECT
         o.id,
         o.order_number,
         o.user_id,
         u.name AS customer_name,
         u.email AS customer_email,
         o.product_id,
         p.name AS product_name,
         p.sku AS product_sku,
         p.category AS product_category,
         o.quantity,
         o.unit_price,
         o.total_amount,
         o.status,
         o.notes,
         o.created_at,
         o.updated_at
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       INNER JOIN products p ON o.product_id = p.id
       WHERE o.id = ?`,
      [insertResult.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Order created successfully.',
      data: createdRows[0],
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (_rollbackErr) {
        // Ignore rollback errors
      }
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const orderId = parsePositiveInt(req.params.id);
    const status = sanitizeString(req.body.status, 20).toLowerCase();

    if (!orderId) {
      throw new AppError('Invalid order ID.', 400);
    }
    if (!VALID_ORDER_STATUSES.has(status)) {
      throw new AppError('Invalid order status.', 400);
    }

    const [existing] = await pool.execute('SELECT id FROM orders WHERE id = ?', [orderId]);
    if (existing.length === 0) {
      throw new AppError('Order not found.', 404);
    }

    await pool.execute('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);

    return res.json({
      success: true,
      message: 'Order status updated successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllOrders,
  createOrder,
  updateOrderStatus,
};
