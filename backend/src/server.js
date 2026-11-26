require('dotenv').config();
const app = require('./app');
const { testConnection } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await testConnection();
    console.log(
      `Connected to MySQL database "${process.env.DB_NAME || 'rds_app'}" at ${
        process.env.DB_HOST || 'localhost'
      }`
    );
  } catch (error) {
    console.warn(
      `Warning: Initial MySQL connection failed (${error.message}). Check backend/.env AWS RDS credentials.`
    );
  }

  app.listen(PORT, () => {
    console.log(`Express API server listening on http://localhost:${PORT}`);
  });
}

startServer();
