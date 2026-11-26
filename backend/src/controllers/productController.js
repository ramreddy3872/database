const { pool } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const {
  parseNonNegativeInt,
  parsePositiveDecimal,
  parsePositiveInt,
  sanitizeString,
  VALID_PRODUCT_STATUSES,
} = require('../utils/validators');

async function getAllProducts(req, res, next) {
  try {
    const search = sanitizeString(req.query.search, 120);
    const category = sanitizeString(req.query.category, 80);
    const status = sanitizeString(req.query.status, 20).toLowerCase();
    const stockFilter = sanitizeString(req.query.stock, 20).toLowerCase();

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR sku LIKE ? OR category LIKE ? OR description LIKE ?)');
      const pattern = `%${search}%`;
      params.push(pattern, pattern, pattern, pattern);
    }

    if (category && category !== 'all') {
      conditions.push('category = ?');
      params.push(category);
    }

    if (status && VALID_PRODUCT_STATUSES.has(status)) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (stockFilter === 'low') {
      conditions.push('stock > 0 AND stock <= 10');
    } else if (stockFilter === 'out') {
      conditions.push('stock = 0');
    } else if (stockFilter === 'in') {
      conditions.push('stock > 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [products] = await pool.execute(
      `SELECT id, sku, name, category, description, price, stock, status, created_at, updated_at
       FROM products ${whereClause}
       ORDER BY created_at DESC, id DESC`,
      params
    );

    return res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    return next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const sku = sanitizeString(req.body.sku, 64).toUpperCase();
    const name = sanitizeString(req.body.name, 160);
    const category = sanitizeString(req.body.category, 80);
    const description = sanitizeString(req.body.description, 1000) || null;
    const price = parsePositiveDecimal(req.body.price);
    const stock = parseNonNegativeInt(req.body.stock ?? 0);
    const status = sanitizeString(req.body.status, 20).toLowerCase() || 'active';

    if (!sku || sku.length < 2) {
      throw new AppError('Product SKU must be at least 2 characters.', 400);
    }
    if (!name || name.length < 2) {
      throw new AppError('Product name must be at least 2 characters.', 400);
    }
    if (!category) {
      throw new AppError('Product category is required.', 400);
    }
    if (price === null) {
      throw new AppError('Product price must be greater than 0.', 400);
    }
    if (stock === null) {
      throw new AppError('Stock must be a non-negative integer.', 400);
    }
    if (!VALID_PRODUCT_STATUSES.has(status)) {
      throw new AppError('Invalid product status.', 400);
    }

    const [existing] = await pool.execute('SELECT id FROM products WHERE sku = ?', [sku]);
    if (existing.length > 0) {
      throw new AppError('A product with this SKU already exists.', 409);
    }

    const [result] = await pool.execute(
      `INSERT INTO products (sku, name, category, description, price, stock, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sku, name, category, description, price, stock, status]
    );

    const [rows] = await pool.execute(
      `SELECT id, sku, name, category, description, price, stock, status, created_at, updated_at
       FROM products WHERE id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: rows[0],
    });
  } catch (error) {
    return next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      throw new AppError('Invalid product ID.', 400);
    }

    const [existingRows] = await pool.execute('SELECT id FROM products WHERE id = ?', [productId]);
    if (existingRows.length === 0) {
      throw new AppError('Product not found.', 404);
    }

    const sku = sanitizeString(req.body.sku, 64).toUpperCase();
    const name = sanitizeString(req.body.name, 160);
    const category = sanitizeString(req.body.category, 80);
    const description = sanitizeString(req.body.description, 1000) || null;
    const price = parsePositiveDecimal(req.body.price);
    const stock = parseNonNegativeInt(req.body.stock);
    const status = sanitizeString(req.body.status, 20).toLowerCase() || 'active';

    if (!sku || sku.length < 2) {
      throw new AppError('Product SKU must be at least 2 characters.', 400);
    }
    if (!name || name.length < 2) {
      throw new AppError('Product name must be at least 2 characters.', 400);
    }
    if (!category) {
      throw new AppError('Product category is required.', 400);
    }
    if (price === null) {
      throw new AppError('Product price must be greater than 0.', 400);
    }
    if (stock === null) {
      throw new AppError('Stock must be a non-negative integer.', 400);
    }
    if (!VALID_PRODUCT_STATUSES.has(status)) {
      throw new AppError('Invalid product status.', 400);
    }

    const [duplicateSku] = await pool.execute(
      'SELECT id FROM products WHERE sku = ? AND id <> ?',
      [sku, productId]
    );
    if (duplicateSku.length > 0) {
      throw new AppError('Another product is already using this SKU.', 409);
    }

    await pool.execute(
      `UPDATE products
       SET sku = ?, name = ?, category = ?, description = ?, price = ?, stock = ?, status = ?
       WHERE id = ?`,
      [sku, name, category, description, price, stock, status, productId]
    );

    const [updatedRows] = await pool.execute(
      `SELECT id, sku, name, category, description, price, stock, status, created_at, updated_at
       FROM products WHERE id = ?`,
      [productId]
    );

    return res.json({
      success: true,
      message: 'Product updated successfully.',
      data: updatedRows[0],
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const productId = parsePositiveInt(req.params.id);
    if (!productId) {
      throw new AppError('Invalid product ID.', 400);
    }

    const [existingRows] = await pool.execute('SELECT id FROM products WHERE id = ?', [productId]);
    if (existingRows.length === 0) {
      throw new AppError('Product not found.', 404);
    }

    await pool.execute('DELETE FROM products WHERE id = ?', [productId]);

    return res.json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
