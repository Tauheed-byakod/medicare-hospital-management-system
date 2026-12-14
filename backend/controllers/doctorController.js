const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired, generateNextCode } = require('../utils/helpers');

const listDoctors = asyncHandler(async (req, res) => {
  const { search = '', department_id = '', availability_status = '', sortBy = 'doctor_id', sortOrder = 'ASC' } = req.query;

  const allowedSort = new Set(['doctor_id', 'full_name', 'experience_years', 'consultation_fee']);
  const orderCol = allowedSort.has(sortBy) ? `d.${sortBy}` : 'd.doctor_id';
  const dir = String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(d.full_name LIKE ? OR d.doctor_code LIKE ? OR d.specialization LIKE ? OR dept.department_name LIKE ?)');
    params.push(like, like, like, like);
  }
  if (department_id) {
    conditions.push('d.department_id = ?');
    params.push(Number(department_id));
  }
  if (availability_status) {
    conditions.push('d.availability_status = ?');
    params.push(availability_status);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT
       d.*,
       dept.department_name,
       COUNT(a.appointment_id) AS total_appointments
     FROM Doctors d
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     LEFT JOIN Appointments a ON d.doctor_id = a.doctor_id
     ${whereClause}
     GROUP BY d.doctor_id
     ORDER BY ${orderCol} ${dir}`,
    params
  );

  res.json({ data: rows });
});

const getDoctorById = asyncHandler(async (req, res) => {
  const doctorId = Number(req.params.id);
  const [rows] = await pool.query(
    `SELECT d.*, dept.department_name
     FROM Doctors d
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     WHERE d.doctor_id = ?`,
    [doctorId]
  );

  if (rows.length === 0) {
    throw new AppError('Doctor not found.', 404);
  }

  const [appointments] = await pool.query(
    'SELECT * FROM v_patient_appointment_history WHERE doctor_id = ? ORDER BY appointment_date DESC, appointment_time DESC LIMIT 20',
    [doctorId]
  );

  res.json({ doctor: rows[0], appointments });
});

const createDoctor = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, [
    'full_name',
    'department_id',
    'specialization',
    'phone',
    'email',
    'experience_years',
    'consultation_fee'
  ]);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const doctorCode = await generateNextCode(pool, 'Doctors', 'doctor_id', 'DOC', 101);
  const {
    full_name,
    department_id,
    specialization,
    phone,
    email,
    experience_years,
    consultation_fee,
    availability_status = 'Available'
  } = req.body;

  const [result] = await pool.query(
    `INSERT INTO Doctors
     (doctor_code, full_name, department_id, specialization, phone, email, experience_years, consultation_fee, availability_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      doctorCode,
      full_name.trim(),
      Number(department_id),
      specialization.trim(),
      phone.trim(),
      email.trim(),
      Number(experience_years),
      Number(consultation_fee),
      availability_status
    ]
  );

  const [created] = await pool.query(
    `SELECT d.*, dept.department_name
     FROM Doctors d
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     WHERE d.doctor_id = ?`,
    [result.insertId]
  );

  res.status(201).json({ message: 'Doctor added successfully.', doctor: created[0] });
});

const updateDoctor = asyncHandler(async (req, res) => {
  const doctorId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Doctors WHERE doctor_id = ?', [doctorId]);
  if (existing.length === 0) {
    throw new AppError('Doctor not found.', 404);
  }
  const cur = existing[0];

  await pool.query(
    `UPDATE Doctors
     SET full_name = ?, department_id = ?, specialization = ?, phone = ?, email = ?,
         experience_years = ?, consultation_fee = ?, availability_status = ?
     WHERE doctor_id = ?`,
    [
      (req.body.full_name ?? cur.full_name).trim(),
      Number(req.body.department_id ?? cur.department_id),
      (req.body.specialization ?? cur.specialization).trim(),
      (req.body.phone ?? cur.phone).trim(),
      (req.body.email ?? cur.email).trim(),
      Number(req.body.experience_years ?? cur.experience_years),
      Number(req.body.consultation_fee ?? cur.consultation_fee),
      req.body.availability_status ?? cur.availability_status,
      doctorId
    ]
  );

  const [updated] = await pool.query(
    `SELECT d.*, dept.department_name
     FROM Doctors d
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     WHERE d.doctor_id = ?`,
    [doctorId]
  );

  res.json({ message: 'Doctor information updated.', doctor: updated[0] });
});

const deleteDoctor = asyncHandler(async (req, res) => {
  const doctorId = Number(req.params.id);
  const [existing] = await pool.query('SELECT doctor_id FROM Doctors WHERE doctor_id = ?', [doctorId]);
  if (existing.length === 0) {
    throw new AppError('Doctor not found.', 404);
  }

  const [[apptCnt], [recCnt], [admCnt]] = await Promise.all([
    pool.query('SELECT COUNT(*) AS cnt FROM Appointments WHERE doctor_id = ?', [doctorId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Medical_Records WHERE doctor_id = ?', [doctorId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Admissions WHERE admitting_doctor_id = ?', [doctorId])
  ]);

  if (apptCnt[0].cnt > 0 || recCnt[0].cnt > 0 || admCnt[0].cnt > 0) {
    throw new AppError(
      'Cannot delete doctor because they have linked appointments, medical records, or patient admissions. Set status to On Leave instead.',
      409
    );
  }

  await pool.query('DELETE FROM Doctors WHERE doctor_id = ?', [doctorId]);
  res.json({ message: 'Doctor deleted successfully.' });
});

module.exports = {
  listDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor
};
