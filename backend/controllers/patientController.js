const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired, calculateAge } = require('../utils/helpers');

const listPatients = asyncHandler(async (req, res) => {
  const { search = '', gender = '', blood_group = '', sortBy = 'patient_id', sortOrder = 'DESC', page = 1, limit = 10 } = req.query;

  const allowedSort = new Set(['patient_id', 'patient_code', 'full_name', 'age', 'registration_date']);
  const orderCol = allowedSort.has(sortBy) ? sortBy : 'patient_id';
  const dir = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(full_name LIKE ? OR patient_code LIKE ? OR phone LIKE ? OR email LIKE ?)');
    params.push(like, like, like, like);
  }
  if (gender) {
    conditions.push('gender = ?');
    params.push(gender);
  }
  if (blood_group) {
    conditions.push('blood_group = ?');
    params.push(blood_group);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (pageNum - 1) * pageSize;

  const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM Patients ${whereClause}`, params);
  const [rows] = await pool.query(
    `SELECT * FROM Patients ${whereClause} ORDER BY ${orderCol} ${dir} LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  res.json({
    data: rows,
    pagination: {
      total: Number(countRows[0].total),
      page: pageNum,
      limit: pageSize,
      totalPages: Math.max(1, Math.ceil(Number(countRows[0].total) / pageSize))
    }
  });
});

const getPatientById = asyncHandler(async (req, res) => {
  const patientId = Number(req.params.id);
  const [patientRows] = await pool.query('SELECT * FROM Patients WHERE patient_id = ?', [patientId]);
  if (patientRows.length === 0) {
    throw new AppError('Patient not found.', 404);
  }

  const [[appointments], [medicalRecords], [prescriptions], [admissions], [bills]] = await Promise.all([
    pool.query(
      'SELECT * FROM v_patient_appointment_history WHERE patient_id = ? ORDER BY appointment_date DESC, appointment_time DESC',
      [patientId]
    ),
    pool.query(
      `SELECT mr.*, d.full_name AS doctor_name, dept.department_name
       FROM Medical_Records mr
       INNER JOIN Doctors d ON mr.doctor_id = d.doctor_id
       INNER JOIN Departments dept ON d.department_id = dept.department_id
       WHERE mr.patient_id = ?
       ORDER BY mr.consultation_date DESC`,
      [patientId]
    ),
    pool.query(
      `SELECT rx.*, d.full_name AS doctor_name
       FROM Prescriptions rx
       INNER JOIN Doctors d ON rx.doctor_id = d.doctor_id
       WHERE rx.patient_id = ?
       ORDER BY rx.prescribed_date DESC`,
      [patientId]
    ),
    pool.query(
      `SELECT adm.*, b.bed_number, r.room_number, r.room_type, d.full_name AS doctor_name
       FROM Admissions adm
       INNER JOIN Beds b ON adm.bed_id = b.bed_id
       INNER JOIN Rooms r ON b.room_id = r.room_id
       INNER JOIN Doctors d ON adm.admitting_doctor_id = d.doctor_id
       WHERE adm.patient_id = ?
       ORDER BY adm.admission_date DESC`,
      [patientId]
    ),
    pool.query(
      'SELECT * FROM v_billing_summary WHERE patient_id = ? ORDER BY bill_date DESC',
      [patientId]
    )
  ]);

  res.json({
    patient: patientRows[0],
    appointments,
    medicalRecords,
    prescriptions,
    admissions,
    bills
  });
});

const createPatient = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, [
    'full_name',
    'gender',
    'date_of_birth',
    'blood_group',
    'phone',
    'address',
    'emergency_contact_name',
    'emergency_contact_phone'
  ]);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const {
    full_name,
    gender,
    date_of_birth,
    blood_group,
    phone,
    email = null,
    address,
    emergency_contact_name,
    emergency_contact_phone,
    registration_date = null
  } = req.body;

  // Calls stored procedure sp_register_patient (demonstrates Stored Procedure integration)
  const [resultSets] = await pool.query(
    'CALL sp_register_patient(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      full_name.trim(),
      gender,
      date_of_birth,
      blood_group,
      phone.trim(),
      email ? email.trim() : null,
      address.trim(),
      emergency_contact_name.trim(),
      emergency_contact_phone.trim(),
      registration_date || null
    ]
  );

  const createdPatient = Array.isArray(resultSets[0]) ? resultSets[0][0] : resultSets[0];
  res.status(201).json({
    message: 'Patient registered successfully.',
    patient: createdPatient
  });
});

const updatePatient = asyncHandler(async (req, res) => {
  const patientId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Patients WHERE patient_id = ?', [patientId]);
  if (existing.length === 0) {
    throw new AppError('Patient not found.', 404);
  }

  const current = existing[0];
  const full_name = (req.body.full_name ?? current.full_name).trim();
  const gender = req.body.gender ?? current.gender;
  const date_of_birth = req.body.date_of_birth ?? current.date_of_birth;
  const age = calculateAge(date_of_birth) ?? current.age;
  const blood_group = req.body.blood_group ?? current.blood_group;
  const phone = (req.body.phone ?? current.phone).trim();
  const email = req.body.email !== undefined ? (req.body.email ? req.body.email.trim() : null) : current.email;
  const address = (req.body.address ?? current.address).trim();
  const emergency_contact_name = (req.body.emergency_contact_name ?? current.emergency_contact_name).trim();
  const emergency_contact_phone = (req.body.emergency_contact_phone ?? current.emergency_contact_phone).trim();

  await pool.query(
    `UPDATE Patients
     SET full_name = ?, gender = ?, date_of_birth = ?, age = ?, blood_group = ?,
         phone = ?, email = ?, address = ?, emergency_contact_name = ?, emergency_contact_phone = ?
     WHERE patient_id = ?`,
    [
      full_name,
      gender,
      date_of_birth,
      age,
      blood_group,
      phone,
      email,
      address,
      emergency_contact_name,
      emergency_contact_phone,
      patientId
    ]
  );

  const [updated] = await pool.query('SELECT * FROM Patients WHERE patient_id = ?', [patientId]);
  res.json({ message: 'Patient record updated.', patient: updated[0] });
});

const deletePatient = asyncHandler(async (req, res) => {
  const patientId = Number(req.params.id);
  const [existing] = await pool.query('SELECT patient_id FROM Patients WHERE patient_id = ?', [patientId]);
  if (existing.length === 0) {
    throw new AppError('Patient not found.', 404);
  }

  // Safeguard check for dependent clinical/financial records
  const [[apptCnt], [billCnt], [admCnt], [recCnt]] = await Promise.all([
    pool.query('SELECT COUNT(*) AS cnt FROM Appointments WHERE patient_id = ?', [patientId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Bills WHERE patient_id = ?', [patientId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Admissions WHERE patient_id = ?', [patientId]),
    pool.query('SELECT COUNT(*) AS cnt FROM Medical_Records WHERE patient_id = ?', [patientId])
  ]);

  if (apptCnt[0].cnt > 0 || billCnt[0].cnt > 0 || admCnt[0].cnt > 0 || recCnt[0].cnt > 0) {
    throw new AppError(
      'Cannot delete patient: patient has linked appointments, admissions, medical records, or billing history.',
      409
    );
  }

  await pool.query('DELETE FROM Patients WHERE patient_id = ?', [patientId]);
  res.json({ message: 'Patient record deleted.' });
});

module.exports = {
  listPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient
};
