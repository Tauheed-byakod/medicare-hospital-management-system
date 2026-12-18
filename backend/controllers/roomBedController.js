const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired } = require('../utils/helpers');

const listRooms = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      r.*,
      dept.department_name,
      COUNT(b.bed_id) AS total_beds,
      SUM(CASE WHEN b.status = 'Available' THEN 1 ELSE 0 END) AS available_beds,
      SUM(CASE WHEN b.status = 'Occupied' THEN 1 ELSE 0 END) AS occupied_beds,
      SUM(CASE WHEN b.status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance_beds
    FROM Rooms r
    LEFT JOIN Departments dept ON r.department_id = dept.department_id
    LEFT JOIN Beds b ON r.room_id = b.room_id
    GROUP BY r.room_id
    ORDER BY r.room_number ASC
  `);
  res.json({ data: rows });
});

const createRoom = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['room_number', 'room_type', 'floor', 'daily_rate']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const { room_number, room_type, department_id = null, floor, daily_rate, description = '', initial_beds = 1 } = req.body;
  const bedCount = Math.min(20, Math.max(0, Number(initial_beds) || 0));

  const created = await withTransaction(async (conn) => {
    const [result] = await conn.query(
      `INSERT INTO Rooms (room_number, room_type, department_id, floor, daily_rate, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [room_number.trim(), room_type, department_id ? Number(department_id) : null, floor.trim(), Number(daily_rate), description.trim()]
    );
    const roomId = result.insertId;

    for (let i = 1; i <= bedCount; i++) {
      await conn.query('INSERT INTO Beds (room_id, bed_number, status) VALUES (?, ?, "Available")', [
        roomId,
        `B${i}`
      ]);
    }

    const [rows] = await conn.query('SELECT * FROM Rooms WHERE room_id = ?', [roomId]);
    return rows[0];
  });

  res.status(201).json({ message: 'Room created successfully.', room: created });
});

const listBeds = asyncHandler(async (req, res) => {
  const { status = '', room_type = '', room_id = '' } = req.query;
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('bed_status = ?');
    params.push(status);
  }
  if (room_type) {
    conditions.push('room_type = ?');
    params.push(room_type);
  }
  if (room_id) {
    conditions.push('room_id = ?');
    params.push(Number(room_id));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT * FROM v_bed_occupancy_summary ${whereClause} ORDER BY room_number ASC, bed_number ASC`,
    params
  );
  res.json({ data: rows });
});

const createBed = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['room_id', 'bed_number']);
  if (missing.length > 0) {
    throw new AppError('Room and bed number are required.', 400);
  }

  const { room_id, bed_number, status = 'Available' } = req.body;
  const [result] = await pool.query(
    'INSERT INTO Beds (room_id, bed_number, status) VALUES (?, ?, ?)',
    [Number(room_id), bed_number.trim(), status]
  );

  const [created] = await pool.query('SELECT * FROM v_bed_occupancy_summary WHERE bed_id = ?', [result.insertId]);
  res.status(201).json({ message: 'Bed added successfully.', bed: created[0] });
});

const updateBedStatus = asyncHandler(async (req, res) => {
  const bedId = Number(req.params.id);
  const { status } = req.body;
  if (!['Available', 'Maintenance'].includes(status)) {
    throw new AppError('Bed status can only be manually toggled between Available and Maintenance.', 400);
  }

  const [beds] = await pool.query('SELECT status FROM Beds WHERE bed_id = ?', [bedId]);
  if (beds.length === 0) {
    throw new AppError('Bed not found.', 404);
  }
  if (beds[0].status === 'Occupied') {
    throw new AppError('Cannot change status of an occupied bed. Discharge the patient first.', 409);
  }

  await pool.query('UPDATE Beds SET status = ? WHERE bed_id = ?', [status, bedId]);
  res.json({ message: `Bed status updated to ${status}.` });
});

const listAdmissions = asyncHandler(async (req, res) => {
  const { status = '' } = req.query;
  const whereClause = status ? 'WHERE adm.status = ?' : '';
  const params = status ? [status] : [];

  const [rows] = await pool.query(
    `SELECT
       adm.*,
       p.patient_code,
       p.full_name AS patient_name,
       p.phone AS patient_phone,
       d.full_name AS doctor_name,
       b.bed_number,
       r.room_number,
       r.room_type,
       r.daily_rate
     FROM Admissions adm
     INNER JOIN Patients p ON adm.patient_id = p.patient_id
     INNER JOIN Doctors d ON adm.admitting_doctor_id = d.doctor_id
     INNER JOIN Beds b ON adm.bed_id = b.bed_id
     INNER JOIN Rooms r ON b.room_id = r.room_id
     ${whereClause}
     ORDER BY adm.admission_date DESC`,
    params
  );

  res.json({ data: rows });
});

const admitPatient = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['patient_id', 'bed_id', 'admitting_doctor_id', 'admission_reason']);
  if (missing.length > 0) {
    throw new AppError(`Missing required fields: ${missing.join(', ')}`, 400);
  }

  const { patient_id, bed_id, admitting_doctor_id, admission_reason } = req.body;

  const admission = await withTransaction(async (conn) => {
    // Lock bed row to avoid race conditions
    const [bedRows] = await conn.query('SELECT bed_id, status FROM Beds WHERE bed_id = ? FOR UPDATE', [Number(bed_id)]);
    if (bedRows.length === 0) {
      throw new AppError('Selected bed does not exist.', 404);
    }
    if (bedRows[0].status !== 'Available') {
      throw new AppError(`Selected bed is currently ${bedRows[0].status}. Please choose an available bed.`, 409);
    }

    const [activePatient] = await conn.query(
      "SELECT admission_id FROM Admissions WHERE patient_id = ? AND status = 'Admitted'",
      [Number(patient_id)]
    );
    if (activePatient.length > 0) {
      throw new AppError('This patient is already admitted to a bed.', 409);
    }

    // Trigger trg_admission_bed_occupied automatically updates Beds.status = 'Occupied'
    // (explicitly update as well for managed cloud MySQL instances that restrict triggers)
    const [result] = await conn.query(
      `INSERT INTO Admissions (patient_id, bed_id, admitting_doctor_id, admission_date, status, admission_reason)
       VALUES (?, ?, ?, NOW(), 'Admitted', ?)`,
      [Number(patient_id), Number(bed_id), Number(admitting_doctor_id), admission_reason.trim()]
    );
    await conn.query("UPDATE Beds SET status = 'Occupied' WHERE bed_id = ?", [Number(bed_id)]);

    const [rows] = await conn.query('SELECT * FROM Admissions WHERE admission_id = ?', [result.insertId]);
    return rows[0];
  });

  res.status(201).json({ message: 'Patient admitted and bed allocated successfully.', admission });
});

const dischargePatient = asyncHandler(async (req, res) => {
  const admissionId = Number(req.params.id);
  const { discharge_notes = '' } = req.body;

  await withTransaction(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM Admissions WHERE admission_id = ? FOR UPDATE', [admissionId]);
    if (rows.length === 0) {
      throw new AppError('Admission record not found.', 404);
    }
    if (rows[0].status === 'Discharged') {
      throw new AppError('Patient has already been discharged.', 400);
    }

    // Trigger trg_discharge_bed_available automatically sets Beds.status = 'Available'
    // (explicitly update as well for managed cloud MySQL instances that restrict triggers)
    await conn.query(
      `UPDATE Admissions
       SET status = 'Discharged', discharge_date = NOW(), discharge_notes = ?
       WHERE admission_id = ?`,
      [discharge_notes.trim() || null, admissionId]
    );
    await conn.query("UPDATE Beds SET status = 'Available' WHERE bed_id = ?", [rows[0].bed_id]);
  });

  res.json({ message: 'Patient discharged and bed marked available.' });
});

module.exports = {
  listRooms,
  createRoom,
  listBeds,
  createBed,
  updateBedStatus,
  listAdmissions,
  admitPatient,
  dischargePatient
};
