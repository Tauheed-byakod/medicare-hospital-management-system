const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    [patientCountRows],
    [doctorCountRows],
    [todayApptRows],
    [bedStatsRows],
    [billingStatsRows],
    [monthlyRegistrations],
    [appointmentByStatus],
    [monthlyAppointments],
    [departmentDistribution],
    [recentAppointments],
    [recentPatients]
  ] = await Promise.all([
    pool.query('SELECT COUNT(*) AS totalPatients FROM Patients'),
    pool.query('SELECT COUNT(*) AS totalDoctors FROM Doctors'),
    pool.query(
      "SELECT COUNT(*) AS todayAppointments FROM Appointments WHERE appointment_date = CURRENT_DATE AND status <> 'Cancelled'"
    ),
    pool.query(
      "SELECT COUNT(*) AS totalBeds, SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS availableBeds FROM Beds"
    ),
    pool.query(
      'SELECT COALESCE(SUM(paid_amount), 0) AS totalRevenue, COALESCE(SUM(pending_balance), 0) AS pendingPayments FROM Bills'
    ),
    pool.query(`
      SELECT
        DATE_FORMAT(registration_date, '%Y-%m') AS monthKey,
        DATE_FORMAT(registration_date, '%b %Y') AS monthLabel,
        COUNT(*) AS count
      FROM Patients
      GROUP BY monthKey, monthLabel
      ORDER BY monthKey ASC
      LIMIT 12
    `),
    pool.query(`
      SELECT status, COUNT(*) AS count
      FROM Appointments
      GROUP BY status
    `),
    pool.query(`
      SELECT
        DATE_FORMAT(appointment_date, '%Y-%m') AS monthKey,
        DATE_FORMAT(appointment_date, '%b %Y') AS monthLabel,
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'Scheduled' THEN 1 ELSE 0 END) AS scheduled,
        SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled
      FROM Appointments
      GROUP BY monthKey, monthLabel
      ORDER BY monthKey ASC
      LIMIT 12
    `),
    pool.query(`
      SELECT
        dept.department_name AS department,
        COUNT(DISTINCT a.patient_id) AS patients,
        COUNT(DISTINCT d.doctor_id) AS doctors,
        COUNT(a.appointment_id) AS appointments
      FROM Departments dept
      LEFT JOIN Doctors d ON dept.department_id = d.department_id
      LEFT JOIN Appointments a ON d.doctor_id = a.doctor_id
      GROUP BY dept.department_id, dept.department_name
      ORDER BY appointments DESC, dept.department_name ASC
    `),
    pool.query(`
      SELECT
        appointment_id,
        appointment_code,
        patient_name,
        patient_code,
        doctor_name,
        department_name,
        appointment_date,
        appointment_time,
        status,
        reason
      FROM v_patient_appointment_history
      ORDER BY appointment_date DESC, appointment_time DESC
      LIMIT 6
    `),
    pool.query(`
      SELECT
        patient_id,
        patient_code,
        full_name,
        gender,
        age,
        blood_group,
        phone,
        registration_date
      FROM Patients
      ORDER BY registration_date DESC, patient_id DESC
      LIMIT 6
    `)
  ]);

  // Build live notifications for topbar
  const [upcomingToday] = await pool.query(`
    SELECT appointment_code, patient_name, doctor_name, appointment_time
    FROM v_patient_appointment_history
    WHERE appointment_date = CURRENT_DATE AND status = 'Scheduled'
    ORDER BY appointment_time ASC
    LIMIT 4
  `);
  const [unpaidBills] = await pool.query(`
    SELECT invoice_number, patient_name, pending_balance
    FROM v_billing_summary
    WHERE payment_status IN ('Pending', 'Partially Paid')
    ORDER BY bill_date DESC
    LIMIT 4
  `);

  const notifications = [
    ...upcomingToday.map((a) => ({
      id: `appt-${a.appointment_code}`,
      type: 'appointment',
      title: `Today: ${a.patient_name}`,
      detail: `${a.doctor_name} at ${String(a.appointment_time).slice(0, 5)}`
    })),
    ...unpaidBills.map((b) => ({
      id: `bill-${b.invoice_number}`,
      type: 'billing',
      title: `Pending Balance: ${b.invoice_number}`,
      detail: `${b.patient_name} — ₹${Number(b.pending_balance).toLocaleString('en-IN')}`
    }))
  ];

  res.json({
    cards: {
      totalPatients: Number(patientCountRows[0].totalPatients || 0),
      totalDoctors: Number(doctorCountRows[0].totalDoctors || 0),
      todayAppointments: Number(todayApptRows[0].todayAppointments || 0),
      availableBeds: Number(bedStatsRows[0].availableBeds || 0),
      totalBeds: Number(bedStatsRows[0].totalBeds || 0),
      totalRevenue: Number(billingStatsRows[0].totalRevenue || 0),
      pendingPayments: Number(billingStatsRows[0].pendingPayments || 0)
    },
    charts: {
      monthlyRegistrations,
      appointmentByStatus,
      monthlyAppointments,
      departmentDistribution
    },
    recentAppointments,
    recentPatients,
    notifications
  });
});

const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    return res.json({ patients: [], doctors: [], appointments: [] });
  }
  const like = `%${q}%`;

  const [[patients], [doctors], [appointments]] = await Promise.all([
    pool.query(
      'SELECT patient_id, patient_code, full_name, phone FROM Patients WHERE full_name LIKE ? OR patient_code LIKE ? OR phone LIKE ? LIMIT 5',
      [like, like, like]
    ),
    pool.query(
      'SELECT doctor_id, doctor_code, full_name, specialization FROM Doctors WHERE full_name LIKE ? OR doctor_code LIKE ? OR specialization LIKE ? LIMIT 5',
      [like, like, like]
    ),
    pool.query(
      'SELECT appointment_id, appointment_code, patient_name, doctor_name, appointment_date, status FROM v_patient_appointment_history WHERE appointment_code LIKE ? OR patient_name LIKE ? OR doctor_name LIKE ? LIMIT 5',
      [like, like, like]
    )
  ]);

  res.json({ patients, doctors, appointments });
});

module.exports = {
  getDashboardStats,
  globalSearch
};
