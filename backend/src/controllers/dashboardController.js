const { pool } = require('../config/db');

async function getDashboardStats(req, res, next) {
  try {
    const [[userStats]] = await pool.execute(`
      SELECT
        COUNT(*) AS total_users,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_users,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS admin_count
      FROM users
    `);

    const [[productStats]] = await pool.execute(`
      SELECT
        COUNT(*) AS total_products,
        COALESCE(SUM(stock), 0) AS total_inventory_units,
        SUM(CASE WHEN stock <= 10 THEN 1 ELSE 0 END) AS low_stock_products
      FROM products
    `);

    const [[orderStats]] = await pool.execute(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders
      FROM orders
    `);

    const [ordersByStatus] = await pool.execute(`
      SELECT status, COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS revenue
      FROM orders
      GROUP BY status
      ORDER BY count DESC
    `);

    const [revenueByCategory] = await pool.execute(`
      SELECT
        p.category,
        COUNT(o.id) AS order_count,
        COALESCE(SUM(o.total_amount), 0) AS revenue
      FROM products p
      LEFT JOIN orders o ON o.product_id = p.id AND o.status <> 'cancelled'
      GROUP BY p.category
      ORDER BY revenue DESC, order_count DESC
    `);

    const [recentOrders] = await pool.execute(`
      SELECT
        o.id,
        o.order_number,
        u.name AS customer_name,
        p.name AS product_name,
        o.quantity,
        o.total_amount,
        o.status,
        o.created_at
      FROM orders o
      INNER JOIN users u ON o.user_id = u.id
      INNER JOIN products p ON o.product_id = p.id
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT 6
    `);

    const [monthlyTrend] = await pool.execute(`
      SELECT
        DATE_FORMAT(created_at, '%Y-%m') AS month,
        COUNT(*) AS order_count,
        COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue
      FROM orders
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
      LIMIT 12
    `);

    return res.json({
      success: true,
      data: {
        summary: {
          totalUsers: Number(userStats.total_users || 0),
          activeUsers: Number(userStats.active_users || 0),
          adminCount: Number(userStats.admin_count || 0),
          totalProducts: Number(productStats.total_products || 0),
          totalInventoryUnits: Number(productStats.total_inventory_units || 0),
          lowStockProducts: Number(productStats.low_stock_products || 0),
          totalOrders: Number(orderStats.total_orders || 0),
          totalRevenue: Number(orderStats.total_revenue || 0),
          pendingOrders: Number(orderStats.pending_orders || 0),
        },
        charts: {
          ordersByStatus: ordersByStatus.map((row) => ({
            status: row.status,
            count: Number(row.count),
            revenue: Number(row.revenue),
          })),
          revenueByCategory: revenueByCategory.map((row) => ({
            category: row.category,
            orderCount: Number(row.order_count),
            revenue: Number(row.revenue),
          })),
          monthlyTrend: monthlyTrend.map((row) => ({
            month: row.month,
            orderCount: Number(row.order_count),
            revenue: Number(row.revenue),
          })),
        },
        recentOrders,
      },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getDashboardStats,
};
