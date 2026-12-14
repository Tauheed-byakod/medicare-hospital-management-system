const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired } = require('../utils/helpers');

const listDepartments = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      dept.*,
      COUNT(DISTINCT doc.doctor_id) AS doctor_count,
      COUNT(DISTINCT stf.staff_id) AS staff_count,
      COUNT(DISTINCT r.room_id) AS room_count
    FROM Departments dept
    LEFT JOIN Doctors doc ON dept.department_id = doc.department_id
    LEFT JOIN Staff stf ON dept.department_id = stf.department_id
    LEFT JOIN Rooms r ON dept.department_id = r.department_id
    GROUP BY dept.department_id
    ORDER BY dept.department_name ASC
  `);
  res.json({ data: rows });
});

const createDepartment = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['department_name']);
  if (missing.length > 0) {
    throw new AppError('Department name is required.', 400);
  }

  const { department_name, description = '', head_doctor_name = '', floor_location = '', phone = '' } = req.body;
  const [result] = await pool.query(
    `INSERT INTO Departments (department_name, description, head_doctor_name, floor_location, phone)
     VALUES (?, ?, ?, ?, ?)`,
    [department_name.trim(), description.trim(), head_doctor_name.trim(), floor_location.trim(), phone.trim()]
  );

  const [created] = await pool.query('SELECT * FROM Departments WHERE department_id = ?', [result.insertId]);
  res.status(201).json({ message: 'Department created successfully.', department: created[0] });
});

const updateDepartment = asyncHandler(async (req, res) => {
  const deptId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Departments WHERE department_id = ?', [deptId]);
  if (existing.length === 0) {
    throw new AppError('Department not found.', 404);
  }
  const cur = existing[0];

  await pool.query(
    `UPDATE Departments
     SET department_name = ?, description = ?, head_doctor_name = ?, floor_location = ?, phone = ?
     WHERE department_id = ?`,
    [
      (req.body.department_name ?? cur.department_name).trim(),
      (req.body.description ?? cur.description ?? '').trim(),
      (req.body.head_doctor_name ?? cur.head_doctor_name ?? '').trim(),
      (req.body.floor_location ?? cur.floor_location ?? '').trim(),
      (req.body.phone ?? cur.phone ?? '').trim(),
      deptId
    ]
  );

  const [updated] = await pool.query('SELECT * FROM Departments WHERE department_id = ?', [deptId]);
  res.json({ message: 'Department updated successfully.', department: updated[0] });
});

const deleteDepartment = asyncHandler(async (req, res) => {
  const deptId = Number(req.params.id);
  const [existing] = await pool.query('SELECT department_id FROM Departments WHERE department_id = ?', [deptId]);
  if (existing.length === 0) {
    throw new AppError('Department not found.', 404);
  }

  const [[docCnt], [staffCnt], [roomCnt]] = await Promise.all([
    pool.query('SELECT COUNT(*) AS cnt FROM Doctors WHERE department_id = ?', [deptId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Staff WHERE department_id = ?', [deptId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Rooms WHERE department_id = ?', [deptId])
  ]);

  if (docCnt[0].cnt > 0 || staffCnt[0].cnt > 0 || roomCnt[0].cnt > 0) {
    throw new AppError(
      'Cannot delete department while doctors, staff, or rooms are still assigned to it.',
      409
    );
  }

  await pool.query('DELETE FROM Departments WHERE department_id = ?', [deptId]);
  res.json({ message: 'Department deleted successfully.' });
});

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment
};
