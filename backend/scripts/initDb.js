const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

/**
 * Splits a SQL script containing DELIMITER directives into individual executable statements.
 */
function parseSqlStatements(sqlText) {
  const lines = sqlText.replace(/\r\n/g, '\n').split('\n');
  const statements = [];
  let delimiter = ';';
  let buffer = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('--')) {
      continue;
    }

    const delimMatch = trimmed.match(/^DELIMITER\s+(\S+)$/i);
    if (delimMatch) {
      delimiter = delimMatch[1];
      continue;
    }

    buffer.push(rawLine);
    const joined = buffer.join('\n').trimEnd();
    if (joined.endsWith(delimiter)) {
      const stmt = joined.slice(0, joined.length - delimiter.length).trim();
      if (stmt) statements.push(stmt);
      buffer = [];
    }
  }

  const leftover = buffer.join('\n').trim();
  if (leftover) statements.push(leftover);
  return statements;
}

/**
 * Adapts CREATE DATABASE / USE medicare_hms statements when deploying to managed cloud MySQL
 * providers that assign a custom database name and restrict CREATE DATABASE privileges.
 */
function filterStatementsForDb(statements) {
  return statements.filter((stmt) => {
    const normalized = stmt.replace(/\s+/g, ' ').trim();
    if (/^CREATE DATABASE\b/i.test(normalized)) {
      return false;
    }
    if (/^USE\s+`?medicare_hms`?$/i.test(normalized)) {
      return false;
    }
    return true;
  });
}

async function run() {
  const forceReset = process.argv.includes('--force');
  const dbName = process.env.DB_NAME || 'medicare_hms';

  const connConfig = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ...(process.env.DB_SSL === 'true'
      ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } }
      : {})
  };

  const connection = await mysql.createConnection(connConfig);

  try {
    try {
      await connection.query(`USE \`${dbName}\``);
    } catch {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await connection.query(`USE \`${dbName}\``);
    }

    const [existingTables] = await connection.query('SHOW TABLES');
    if (existingTables.length > 0 && !forceReset) {
      console.log(
        `ℹ️ Database '${dbName}' already contains ${existingTables.length} tables/views. Skipping destructive reset (pass --force to re-initialize).`
      );
      return;
    }

    const rootDir = path.resolve(__dirname, '..', '..');
    const schemaSql = fs.readFileSync(path.join(rootDir, 'database', 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(rootDir, 'database', 'seed.sql'), 'utf8');

    let triggersSkipped = false;
    console.log(`⏳ Applying database/schema.sql to '${dbName}'...`);
    for (const stmt of filterStatementsForDb(parseSqlStatements(schemaSql))) {
      try {
        await connection.query(stmt);
      } catch (err) {
        // Managed MySQL hosts with binlog enabled and without SUPER block CREATE TRIGGER (errno 1419).
        // Application controllers enforce the exact same rules transactionally.
        if (err.errno === 1419 && /^CREATE\s+TRIGGER\b/i.test(stmt.trim())) {
          triggersSkipped = true;
          console.warn('⚠️ Trigger skipped (cloud MySQL lacks SUPER privilege for binlog triggers); backend transactional guards remain active.');
          continue;
        }
        throw err;
      }
    }
    console.log('✅ Schema, views, and stored procedures created.');

    console.log(`⏳ Applying database/seed.sql to '${dbName}'...`);
    for (const stmt of filterStatementsForDb(parseSqlStatements(seedSql))) {
      await connection.query(stmt);
    }

    if (triggersSkipped) {
      // Reconcile bed occupancy and billing balances since triggers were skipped on this host
      await connection.query(`
        UPDATE Beds b
        INNER JOIN Admissions a ON b.bed_id = a.bed_id AND a.status = 'Admitted'
        SET b.status = 'Occupied'
      `);
      await connection.query(`
        UPDATE Bills b
        LEFT JOIN (
          SELECT bill_id, COALESCE(SUM(amount), 0.00) AS total_paid
          FROM Payments
          GROUP BY bill_id
        ) p ON b.bill_id = p.bill_id
        SET b.paid_amount = COALESCE(p.total_paid, 0.00),
            b.pending_balance = GREATEST(b.total_amount - COALESCE(p.total_paid, 0.00), 0.00),
            b.payment_status = CASE
              WHEN GREATEST(b.total_amount - COALESCE(p.total_paid, 0.00), 0.00) <= 0.00 THEN 'Paid'
              WHEN COALESCE(p.total_paid, 0.00) > 0.00 THEN 'Partially Paid'
              ELSE 'Pending'
            END
      `);
      console.log('✅ Reconciled seeded bed statuses and billing payment totals.');
    }

    console.log('✅ Sample data seeded successfully.');
  } finally {
    await connection.end();
  }
}

run().catch((err) => {
  console.error('❌ Database initialization failed:', err.message);
  process.exit(1);
});
