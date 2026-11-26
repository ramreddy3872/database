require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { getDbConfig } = require('../config/db');

const DB_NAME = process.env.DB_NAME || 'rds_app';
const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Admin@123';

async function initDatabase() {
  const rootConfig = getDbConfig(false);
  const connection = await mysql.createConnection(rootConfig);

  try {
    console.log(`Connecting to MySQL host: ${rootConfig.host}:${rootConfig.port}`);

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, '')}\`
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${DB_NAME.replace(/`/g, '')}\``);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(191) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'manager', 'staff', 'customer') NOT NULL DEFAULT 'staff',
        status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        department VARCHAR(100) DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_users_email (email),
        KEY idx_users_role_status (role, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS products (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        sku VARCHAR(64) NOT NULL,
        name VARCHAR(160) NOT NULL,
        category VARCHAR(80) NOT NULL,
        description TEXT DEFAULT NULL,
        price DECIMAL(10, 2) NOT NULL,
        stock INT UNSIGNED NOT NULL DEFAULT 0,
        status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_products_sku (sku),
        KEY idx_products_category (category),
        KEY idx_products_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        order_number VARCHAR(40) NOT NULL,
        user_id INT UNSIGNED NOT NULL,
        product_id INT UNSIGNED NOT NULL,
        quantity INT UNSIGNED NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        total_amount DECIMAL(12, 2) NOT NULL,
        status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
        notes VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_orders_order_number (order_number),
        KEY idx_orders_user_id (user_id),
        KEY idx_orders_product_id (product_id),
        KEY idx_orders_status_created (status, created_at),
        CONSTRAINT fk_orders_user
          FOREIGN KEY (user_id) REFERENCES users (id)
          ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT fk_orders_product
          FOREIGN KEY (product_id) REFERENCES products (id)
          ON DELETE RESTRICT ON UPDATE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

    const seedUsers = [
      ['Elena Vance', 'admin@cloudops.io', passwordHash, 'admin', 'active', 'Platform Engineering'],
      ['Marcus Chen', 'marcus.chen@cloudops.io', passwordHash, 'manager', 'active', 'Cloud Operations'],
      ['Priya Patel', 'priya.patel@cloudops.io', passwordHash, 'staff', 'active', 'Inventory Control'],
      ["Liam O'Connor", 'liam.oconnor@cloudops.io', passwordHash, 'customer', 'active', 'Enterprise Accounts'],
      ['Sofia Rodriguez', 'sofia.rodriguez@cloudops.io', passwordHash, 'customer', 'active', 'Retail Partners'],
      ['Noah Kim', 'noah.kim@cloudops.io', passwordHash, 'staff', 'inactive', 'Fulfillment'],
    ];

    for (const user of seedUsers) {
      await connection.execute(
        `INSERT INTO users (name, email, password_hash, role, status, department)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), department = VALUES(department)`,
        user
      );
    }

    const seedProducts = [
      ['HW-SRV-001', 'RackMount Pro X4 Server', 'Compute', 'Dual-socket enterprise rack server with redundant PSU and NVMe bays.', 3499.00, 14, 'active'],
      ['NET-SW-012', 'CoreSwitch 48P 10GbE', 'Networking', 'Managed L3 48-port 10GbE SFP+ aggregation switch.', 1850.00, 22, 'active'],
      ['STR-NV-108', 'Enterprise NVMe Array 16TB', 'Storage', 'High-IOPS U.3 NVMe storage array for database workloads.', 2290.00, 9, 'active'],
      ['SEC-FW-004', 'EdgeGuard UTM Firewall', 'Security', 'Next-gen hardware firewall with hardware TLS inspection.', 1240.00, 18, 'active'],
      ['CLD-LIC-09', 'ClusterOS Enterprise License', 'Software', 'Annual node license for automated orchestration and telemetry.', 599.00, 120, 'active'],
      ['PWR-UPS-07', 'SmartUPS 3000VA Rack', 'Power', 'Online double-conversion rackmount uninterruptible power supply.', 890.00, 6, 'active'],
    ];

    for (const product of seedProducts) {
      await connection.execute(
        `INSERT INTO products (sku, name, category, description, price, stock, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), category = VALUES(category)`,
        product
      );
    }

    const [[orderCountRow]] = await connection.query('SELECT COUNT(*) AS count FROM orders');
    if (Number(orderCountRow.count) === 0) {
      const [userRows] = await connection.query('SELECT id, email FROM users');
      const [productRows] = await connection.query('SELECT id, sku, price FROM products');

      const userByEmail = Object.fromEntries(userRows.map((u) => [u.email, u.id]));
      const productBySku = Object.fromEntries(productRows.map((p) => [p.sku, p]));

      const sampleOrders = [
        {
          orderNumber: 'ORD-20261101-A101',
          email: 'liam.oconnor@cloudops.io',
          sku: 'HW-SRV-001',
          quantity: 2,
          status: 'delivered',
          notes: 'Primary US-East rack expansion',
        },
        {
          orderNumber: 'ORD-20261108-B204',
          email: 'sofia.rodriguez@cloudops.io',
          sku: 'NET-SW-012',
          quantity: 3,
          status: 'shipped',
          notes: 'Core aggregation upgrade',
        },
        {
          orderNumber: 'ORD-20261114-C309',
          email: 'marcus.chen@cloudops.io',
          sku: 'STR-NV-108',
          quantity: 2,
          status: 'processing',
          notes: 'RDS read-replica storage tier',
        },
        {
          orderNumber: 'ORD-20261120-D412',
          email: 'liam.oconnor@cloudops.io',
          sku: 'CLD-LIC-09',
          quantity: 10,
          status: 'delivered',
          notes: 'Annual cluster renewal',
        },
        {
          orderNumber: 'ORD-20261124-E515',
          email: 'sofia.rodriguez@cloudops.io',
          sku: 'SEC-FW-004',
          quantity: 2,
          status: 'pending',
          notes: 'Edge POP deployment',
        },
      ];

      for (const item of sampleOrders) {
        const userId = userByEmail[item.email];
        const product = productBySku[item.sku];
        if (!userId || !product) continue;

        const unitPrice = Number(product.price);
        const totalAmount = Number((unitPrice * item.quantity).toFixed(2));

        await connection.execute(
          `INSERT INTO orders (order_number, user_id, product_id, quantity, unit_price, total_amount, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.orderNumber,
            userId,
            product.id,
            item.quantity,
            unitPrice,
            totalAmount,
            item.status,
            item.notes,
          ]
        );
      }
    }

    console.log('Database schema and sample seed data initialized successfully.');
    console.log(`Demo admin login -> Email: admin@cloudops.io | Password: ${DEFAULT_PASSWORD}`);
  } finally {
    await connection.end();
  }
}

initDatabase().catch((error) => {
  console.error('Database initialization failed:', error.message);
  process.exit(1);
});
