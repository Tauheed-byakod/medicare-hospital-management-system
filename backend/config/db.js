const mysql = require('mysql2/promise');
require('dotenv').config();

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'medicare_hms',
  waitForConnections: true,
  connectionLimit: isServerless ? 1 : Number(process.env.DB_POOL_LIMIT || 4),
  maxIdle: isServerless ? 0 : 2,
  idleTimeout: isServerless ? 5000 : 30000,
  enableKeepAlive: !isServerless,
  queueLimit: 0,
  dateStrings: true,
  ...(process.env.DB_SSL === 'true'
    ? {
        ssl: {
          rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true'
        }
      }
    : {})
};

const pool = mysql.createPool(dbConfig);

const TRANSIENT_DB_ERRORS = new Set([
  'ER_USER_LIMIT_REACHED',
  'ER_TOO_MANY_USER_CONNECTIONS',
  'ECONNRESET',
  'PROTOCOL_CONNECTION_LOST'
]);

async function withDbRetry(fn) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (TRANSIENT_DB_ERRORS.has(err.code) && attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, 200 * (attempt + 1)));
        continue;
      }
      throw err;
    }
  }
}

const rawPoolQuery = pool.query.bind(pool);
pool.query = (...args) => withDbRetry(() => rawPoolQuery(...args));

const rawGetConnection = pool.getConnection.bind(pool);
pool.getConnection = () => withDbRetry(() => rawGetConnection());

/**
 * Verifies database connectivity on server startup.
 */
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    return true;
  } finally {
    connection.release();
  }
}

/**
 * Executes a callback inside a MySQL ACID transaction with automatic commit/rollback.
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<any>} callback
 */
async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  dbConfig,
  testConnection,
  withTransaction
};
