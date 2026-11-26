const mysql = require('mysql2/promise');
require('dotenv').config();

function getDbConfig(includeDatabase = true) {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  };

  if (includeDatabase) {
    config.database = process.env.DB_NAME || 'rds_app';
  }

  if (process.env.DB_SSL === 'true') {
    config.ssl = {
      rejectUnauthorized: false,
    };
  }

  return config;
}

const pool = mysql.createPool(getDbConfig(true));

async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  getDbConfig,
  testConnection,
};
