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

async function run() {
  const forceReset = process.argv.includes('--force');
  const dbName = process.env.DB_NAME || 'medicare_hms';

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${dbName}\``);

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

    console.log('⏳ Applying database/schema.sql...');
    for (const stmt of parseSqlStatements(schemaSql)) {
      await connection.query(stmt);
    }
    console.log('✅ Schema, views, triggers, and stored procedures created.');

    console.log('⏳ Applying database/seed.sql...');
    for (const stmt of parseSqlStatements(seedSql)) {
      await connection.query(stmt);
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
