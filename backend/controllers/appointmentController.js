const { pool } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired, generateNextCode } = require('../utils/helpers');

const listAppointments = asyncHandler(async (req, res) => {
  const { search = '', status = '', doctor_id = '', date = '', page = 1, limit = 15 } = req.query;

  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(appointment_code LIKE ? OR patient_name LIKE ? OR doctor_name LIKE ? OR reason LIKE ?)');
    params.push(like, like, like, like);
  }
  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (doctor_id) {
    conditions.push('doctor_id = ?');
    params.push(Number(doctor_id));
  }
  if (date) {
    conditions.push('appointment_date = ?');
    params.push(date);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (pageNum - 1) * pageSize;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM v_patient_appointment_history ${whereClause}`,
    params
  );
  const [rows] = await pool.query(
    `SELECT * FROM v_patient_appointment_history ${whereClause}
     ORDER BY appointment_date DESC, appointment_time DESC
     LIMIT ? OFFSET ?`,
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

const createAppointment = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['patient_id', 'doctor_id', 'appointment_date', 'appointment_time', 'reason']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const { patient_id, doctor_id, appointment_date, appointment_time, reason, notes = '' } = req.body;
  const normalizedTime = appointment_time.length === 5 ? `${appointment_time}:00` : appointment_time;

  // Application-level check (also enforced at DB level by trigger trg_prevent_double_booking)
  const [conflicts] = await pool.query(
    `SELECT appointment_code FROM Appointments
     WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status <> 'Cancelled'`,
    [Number(doctor_id), appointment_date, normalizedTime]
  );

  if (conflicts.length > 0) {
    throw new AppError(
      `Doctor already has an appointment (${conflicts[0].appointment_code}) at ${appointment_date} ${normalizedTime.slice(0, 5)}. Please select another time slot.`,
      409
    );
  }

  const appointmentCode = await generateNextCode(pool, 'Appointments', 'appointment_id', 'APT', 1001);
  const [result] = await pool.query(
    `INSERT INTO Appointments (appointment_code, patient_id, doctor_id, appointment_date, appointment_time, reason, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, 'Scheduled', ?)`,
    [appointmentCode, Number(patient_id), Number(doctor_id), appointment_date, normalizedTime, reason.trim(), notes.trim()]
  );

  const [created] = await pool.query(
    'SELECT * FROM v_patient_appointment_history WHERE appointment_id = ?',
    [result.insertId]
  );
  res.status(201).json({ message: 'Appointment scheduled successfully.', appointment: created[0] });
});

const updateAppointment = asyncHandler(async (req, res) => {
  const appointmentId = Number(req.params.id);
  const [existing] = await pool.query('SELECT * FROM Appointments WHERE appointment_id = ?', [appointmentId]);
  if (existing.length === 0) {
    throw new AppError('Appointment not found.', 404);
  }
  const cur = existing[0];

  const doctorId = Number(req.body.doctor_id ?? cur.doctor_id);
  const apptDate = req.body.appointment_date ?? cur.appointment_date;
  const rawTime = req.body.appointment_time ?? cur.appointment_time;
  const apptTime = rawTime.length === 5 ? `${rawTime}:00` : rawTime;
  const status = req.body.status ?? cur.status;
  const reason = (req.body.reason ?? cur.reason).trim();
  const notes = (req.body.notes ?? cur.notes ?? '').trim();

  if (status !== 'Cancelled') {
    const [conflicts] = await pool.query(
      `SELECT appointment_code FROM Appointments
       WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ? AND status <> 'Cancelled' AND appointment_id <> ?`,
      [doctorId, apptDate, apptTime, appointmentId]
    );
    if (conflicts.length > 0) {
      throw new AppError(
        `Doctor already has an appointment (${conflicts[0].appointment_code}) at ${apptDate} ${apptTime.slice(0, 5)}. Please select another time slot.`,
        409
      );
    }
  }

  await pool.query(
    `UPDATE Appointments
     SET doctor_id = ?, appointment_date = ?, appointment_time = ?, reason = ?, status = ?, notes = ?
     WHERE appointment_id = ?`,
    [doctorId, apptDate, apptTime, reason, status, notes, appointmentId]
  );

  const [updated] = await pool.query(
    'SELECT * FROM v_patient_appointment_history WHERE appointment_id = ?',
    [appointmentId]
  );
  res.json({ message: 'Appointment updated.', appointment: updated[0] });
});

const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appointmentId = Number(req.params.id);
  const { status } = req.body;
  if (!['Scheduled', 'Completed', 'Cancelled'].includes(status)) {
    throw new AppError('Status must be Scheduled, Completed, or Cancelled.', 400);
  }

  const [result] = await pool.query('UPDATE Appointments SET status = ? WHERE appointment_id = ?', [status, appointmentId]);
  if (result.affectedRows === 0) {
    throw new AppError('Appointment not found.', 404);
  }

  const [updated] = await pool.query(
    'SELECT * FROM v_patient_appointment_history WHERE appointment_id = ?',
    [appointmentId]
  );
  res.json({ message: `Appointment marked as ${status}.`, appointment: updated[0] });
});

const deleteAppointment = asyncHandler(async (req, res) => {
  const appointmentId = Number(req.params.id);
  const [result] = await pool.query('DELETE FROM Appointments WHERE appointment_id = ?', [appointmentId]);
  if (result.affectedRows === 0) {
    throw new AppError('Appointment not found.', 404);
  }
  res.json({ message: 'Appointment deleted.' });
});

module.exports = {
  listAppointments,
  createAppointment,
  updateAppointment,
  updateAppointmentStatus,
  deleteAppointment
};
