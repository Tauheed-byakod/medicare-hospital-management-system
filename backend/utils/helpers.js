/**
 * Calculates integer age in years from a YYYY-MM-DD birth date string.
 */
function calculateAge(dobString) {
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return Math.max(age, 0);
}

/**
 * Generates sequential human-readable hospital entity codes (e.g. DOC-109, INV-2026-0012).
 */
async function generateNextCode(executor, table, idCol, prefix, offset = 101) {
  const [rows] = await executor.query(`SELECT COALESCE(MAX(${idCol}), 0) AS maxId FROM ${table}`);
  const nextNum = Number(rows[0].maxId) + offset;
  return `${prefix}-${nextNum}`;
}

/**
 * Validates required fields in request body.
 */
function assertRequired(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  return missing;
}

module.exports = {
  calculateAge,
  generateNextCode,
  assertRequired
};
