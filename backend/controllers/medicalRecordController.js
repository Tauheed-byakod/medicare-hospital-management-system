const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired } = require('../utils/helpers');

const listMedicalRecords = asyncHandler(async (req, res) => {
  const { search = '', patient_id = '', doctor_id = '' } = req.query;
  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(p.full_name LIKE ? OR p.patient_code LIKE ? OR mr.diagnosis LIKE ? OR mr.symptoms LIKE ? OR d.full_name LIKE ?)');
    params.push(like, like, like, like, like);
  }
  if (patient_id) {
    conditions.push('mr.patient_id = ?');
    params.push(Number(patient_id));
  }
  if (doctor_id) {
    conditions.push('mr.doctor_id = ?');
    params.push(Number(doctor_id));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT
       mr.*,
       p.patient_code,
       p.full_name AS patient_name,
       d.doctor_code,
       d.full_name AS doctor_name,
       dept.department_name
     FROM Medical_Records mr
     INNER JOIN Patients p ON mr.patient_id = p.patient_id
     INNER JOIN Doctors d ON mr.doctor_id = d.doctor_id
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     ${whereClause}
     ORDER BY mr.consultation_date DESC, mr.record_id DESC`,
    params
  );

  res.json({ data: rows });
});

const createMedicalRecord = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['patient_id', 'doctor_id', 'consultation_date', 'symptoms', 'diagnosis', 'treatment']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const {
    patient_id,
    doctor_id,
    appointment_id = null,
    consultation_date,
    symptoms,
    diagnosis,
    treatment,
    vital_signs = '',
    follow_up_date = null
  } = req.body;

  const [result] = await pool.query(
    `INSERT INTO Medical_Records
     (patient_id, doctor_id, appointment_id, consultation_date, symptoms, diagnosis, treatment, vital_signs, follow_up_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(patient_id),
      Number(doctor_id),
      appointment_id ? Number(appointment_id) : null,
      consultation_date,
      symptoms.trim(),
      diagnosis.trim(),
      treatment.trim(),
      vital_signs.trim() || null,
      follow_up_date || null
    ]
  );

  const [created] = await pool.query(
    `SELECT mr.*, p.patient_code, p.full_name AS patient_name, d.full_name AS doctor_name, dept.department_name
     FROM Medical_Records mr
     INNER JOIN Patients p ON mr.patient_id = p.patient_id
     INNER JOIN Doctors d ON mr.doctor_id = d.doctor_id
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     WHERE mr.record_id = ?`,
    [result.insertId]
  );

  res.status(201).json({ message: 'Medical record created.', record: created[0] });
});

const updateMedicalRecord = asyncHandler(async (req, res) => {
  const recordId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Medical_Records WHERE record_id = ?', [recordId]);
  if (existing.length === 0) {
    throw new AppError('Medical record not found.', 404);
  }
  const cur = existing[0];

  await pool.query(
    `UPDATE Medical_Records
     SET consultation_date = ?, symptoms = ?, diagnosis = ?, treatment = ?, vital_signs = ?, follow_up_date = ?
     WHERE record_id = ?`,
    [
      req.body.consultation_date ?? cur.consultation_date,
      (req.body.symptoms ?? cur.symptoms).trim(),
      (req.body.diagnosis ?? cur.diagnosis).trim(),
      (req.body.treatment ?? cur.treatment).trim(),
      req.body.vital_signs !== undefined ? (req.body.vital_signs || null) : cur.vital_signs,
      req.body.follow_up_date !== undefined ? (req.body.follow_up_date || null) : cur.follow_up_date,
      recordId
    ]
  );

  const [updated] = await pool.query(
    `SELECT mr.*, p.patient_code, p.full_name AS patient_name, d.full_name AS doctor_name, dept.department_name
     FROM Medical_Records mr
     INNER JOIN Patients p ON mr.patient_id = p.patient_id
     INNER JOIN Doctors d ON mr.doctor_id = d.doctor_id
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     WHERE mr.record_id = ?`,
    [recordId]
  );
  res.json({ message: 'Medical record updated.', record: updated[0] });
});

const deleteMedicalRecord = asyncHandler(async (req, res) => {
  const recordId = Number(req.params.id);
  const [result] = await pool.query('DELETE FROM Medical_Records WHERE record_id = ?', [recordId]);
  if (result.affectedRows === 0) {
    throw new AppError('Medical record not found.', 404);
  }
  res.json({ message: 'Medical record deleted.' });
});

module.exports = {
  listMedicalRecords,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord
};
