const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired, generateNextCode } = require('../utils/helpers');

const listPrescriptions = asyncHandler(async (req, res) => {
  const { search = '', patient_id = '' } = req.query;
  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(rx.prescription_code LIKE ? OR p.full_name LIKE ? OR d.full_name LIKE ?)');
    params.push(like, like, like);
  }
  if (patient_id) {
    conditions.push('rx.patient_id = ?');
    params.push(Number(patient_id));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT
       rx.*,
       p.patient_code,
       p.full_name AS patient_name,
       d.doctor_code,
       d.full_name AS doctor_name,
       dept.department_name
     FROM Prescriptions rx
     INNER JOIN Patients p ON rx.patient_id = p.patient_id
     INNER JOIN Doctors d ON rx.doctor_id = d.doctor_id
     INNER JOIN Departments dept ON d.department_id = dept.department_id
     ${whereClause}
     ORDER BY rx.prescribed_date DESC, rx.prescription_id DESC`,
    params
  );

  if (rows.length === 0) {
    return res.json({ data: [] });
  }

  const rxIds = rows.map((r) => r.prescription_id);
  const [items] = await pool.query(
    'SELECT * FROM Prescription_Items WHERE prescription_id IN (?) ORDER BY item_id ASC',
    [rxIds]
  );

  const itemsByRx = items.reduce((acc, item) => {
    if (!acc[item.prescription_id]) acc[item.prescription_id] = [];
    acc[item.prescription_id].push(item);
    return acc;
  }, {});

  const data = rows.map((r) => ({
    ...r,
    items: itemsByRx[r.prescription_id] || []
  }));

  res.json({ data });
});

const createPrescription = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['patient_id', 'doctor_id', 'prescribed_date']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const { patient_id, doctor_id, record_id = null, prescribed_date, notes = '', items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError('At least one medicine item is required.', 400);
  }

  for (const item of items) {
    if (!item.medicine_name || !item.dosage || !item.frequency || !item.duration) {
      throw new AppError('Each prescription item must include medicine name, dosage, frequency, and duration.', 400);
    }
  }

  const createdPrescription = await withTransaction(async (conn) => {
    const rxCode = await generateNextCode(conn, 'Prescriptions', 'prescription_id', 'RX', 1001);
    const [result] = await conn.query(
      `INSERT INTO Prescriptions (prescription_code, patient_id, doctor_id, record_id, prescribed_date, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [rxCode, Number(patient_id), Number(doctor_id), record_id ? Number(record_id) : null, prescribed_date, notes.trim() || null]
    );

    const prescriptionId = result.insertId;
    for (const item of items) {
      await conn.query(
        `INSERT INTO Prescription_Items (prescription_id, medicine_name, dosage, frequency, duration, instructions)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          prescriptionId,
          item.medicine_name.trim(),
          item.dosage.trim(),
          item.frequency.trim(),
          item.duration.trim(),
          item.instructions ? item.instructions.trim() : null
        ]
      );
    }

    const [rxRows] = await conn.query(
      `SELECT rx.*, p.patient_code, p.full_name AS patient_name, d.full_name AS doctor_name
       FROM Prescriptions rx
       INNER JOIN Patients p ON rx.patient_id = p.patient_id
       INNER JOIN Doctors d ON rx.doctor_id = d.doctor_id
       WHERE rx.prescription_id = ?`,
      [prescriptionId]
    );
    const [rxItems] = await conn.query('SELECT * FROM Prescription_Items WHERE prescription_id = ?', [prescriptionId]);

    return { ...rxRows[0], items: rxItems };
  });

  res.status(201).json({ message: 'Prescription created successfully.', prescription: createdPrescription });
});

const deletePrescription = asyncHandler(async (req, res) => {
  const rxId = Number(req.params.id);
  const [result] = await pool.query('DELETE FROM Prescriptions WHERE prescription_id = ?', [rxId]);
  if (result.affectedRows === 0) {
    throw new AppError('Prescription not found.', 404);
  }
  res.json({ message: 'Prescription deleted.' });
});

module.exports = {
  listPrescriptions,
  createPrescription,
  deletePrescription
};
