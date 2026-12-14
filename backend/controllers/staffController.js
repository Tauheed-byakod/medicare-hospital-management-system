const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired, generateNextCode } = require('../utils/helpers');

const listStaff = asyncHandler(async (req, res) => {
  const { search = '', department_id = '', status = '' } = req.query;
  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(s.full_name LIKE ? OR s.staff_code LIKE ? OR s.designation LIKE ? OR dept.department_name LIKE ?)');
    params.push(like, like, like, like);
  }
  if (department_id) {
    conditions.push('s.department_id = ?');
    params.push(Number(department_id));
  }
  if (status) {
    conditions.push('s.status = ?');
    params.push(status);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT s.*, dept.department_name
     FROM Staff s
     INNER JOIN Departments dept ON s.department_id = dept.department_id
     ${whereClause}
     ORDER BY s.staff_id DESC`,
    params
  );

  res.json({ data: rows });
});

const createStaff = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['full_name', 'designation', 'department_id', 'phone', 'email', 'salary']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const staffCode = await generateNextCode(pool, 'Staff', 'staff_id', 'STF', 101);
  const { full_name, designation, department_id, phone, email, salary, join_date = null, status = 'Active' } = req.body;

  const [result] = await pool.query(
    `INSERT INTO Staff (staff_code, full_name, designation, department_id, phone, email, salary, join_date, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?)`,
    [staffCode, full_name.trim(), designation.trim(), Number(department_id), phone.trim(), email.trim(), Number(salary), join_date || null, status]
  );

  const [created] = await pool.query(
    `SELECT s.*, dept.department_name
     FROM Staff s
     INNER JOIN Departments dept ON s.department_id = dept.department_id
     WHERE s.staff_id = ?`,
    [result.insertId]
  );

  res.status(201).json({ message: 'Staff member added.', staff: created[0] });
});

const updateStaff = asyncHandler(async (req, res) => {
  const staffId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Staff WHERE staff_id = ?', [staffId]);
  if (existing.length === 0) {
    throw new AppError('Staff member not found.', 404);
  }
  const cur = existing[0];

  await pool.query(
    `UPDATE Staff
     SET full_name = ?, designation = ?, department_id = ?, phone = ?, email = ?, salary = ?, status = ?
     WHERE staff_id = ?`,
    [
      (req.body.full_name ?? cur.full_name).trim(),
      (req.body.designation ?? cur.designation).trim(),
      Number(req.body.department_id ?? cur.department_id),
      (req.body.phone ?? cur.phone).trim(),
      (req.body.email ?? cur.email).trim(),
      Number(req.body.salary ?? cur.salary),
      req.body.status ?? cur.status,
      staffId
    ]
  );

  const [updated] = await pool.query(
    `SELECT s.*, dept.department_name
     FROM Staff s
     INNER JOIN Departments dept ON s.department_id = dept.department_id
     WHERE s.staff_id = ?`,
    [staffId]
  );
  res.json({ message: 'Staff details updated.', staff: updated[0] });
});

const deleteStaff = asyncHandler(async (req, res) => {
  const staffId = Number(req.params.id);
  const [result] = await pool.query('DELETE FROM Staff WHERE staff_id = ?', [staffId]);
  if (result.affectedRows === 0) {
    throw new AppError('Staff member not found.', 404);
  }
  res.json({ message: 'Staff member removed.' });
});

module.exports = {
  listStaff,
  createStaff,
  updateStaff,
  deleteStaff
};
