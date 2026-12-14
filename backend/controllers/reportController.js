const { pool } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');

const getReportsOverview = asyncHandler(async (req, res) => {
  const [
    [patientSummary],
    [monthlyRegistrations],
    [monthlyAppointments],
    [doctorWiseAppointments],
    [deptStatsResult],
    [monthlyRevenue],
    [paymentMethodBreakdown],
    [pendingPayments],
    [bedOccupancyByType]
  ] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) AS totalPatients,
        SUM(CASE WHEN gender = 'Male' THEN 1 ELSE 0 END) AS maleCount,
        SUM(CASE WHEN gender = 'Female' THEN 1 ELSE 0 END) AS femaleCount,
        SUM(CASE WHEN gender = 'Other' THEN 1 ELSE 0 END) AS otherCount,
        ROUND(AVG(age), 1) AS avgAge
      FROM Patients
    `),
    pool.query(`
      SELECT
        DATE_FORMAT(registration_date, '%Y-%m') AS monthKey,
        DATE_FORMAT(registration_date, '%b %Y') AS monthLabel,
        COUNT(*) AS total
      FROM Patients
      GROUP BY monthKey, monthLabel
      ORDER BY monthKey ASC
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
    `),
    pool.query(`
      SELECT
        d.doctor_code,
        d.full_name AS doctor_name,
        dept.department_name,
        d.consultation_fee,
        COUNT(a.appointment_id) AS total_appointments,
        SUM(CASE WHEN a.status = 'Completed' THEN 1 ELSE 0 END) AS completed_appointments,
        SUM(CASE WHEN a.status = 'Scheduled' THEN 1 ELSE 0 END) AS scheduled_appointments,
        SUM(CASE WHEN a.status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_appointments
      FROM Doctors d
      INNER JOIN Departments dept ON d.department_id = dept.department_id
      LEFT JOIN Appointments a ON d.doctor_id = a.doctor_id
      GROUP BY d.doctor_id, d.doctor_code, d.full_name, dept.department_name, d.consultation_fee
      ORDER BY total_appointments DESC
    `),
    pool.query('CALL sp_get_department_stats()'),
    pool.query(`
      SELECT
        DATE_FORMAT(bill_date, '%Y-%m') AS monthKey,
        DATE_FORMAT(bill_date, '%b %Y') AS monthLabel,
        SUM(total_amount) AS totalBilled,
        SUM(paid_amount) AS totalCollected,
        SUM(pending_balance) AS totalPending
      FROM Bills
      GROUP BY monthKey, monthLabel
      ORDER BY monthKey ASC
    `),
    pool.query(`
      SELECT
        payment_method,
        COUNT(*) AS transaction_count,
        SUM(amount) AS total_amount
      FROM Payments
      GROUP BY payment_method
      ORDER BY total_amount DESC
    `),
    pool.query(`
      SELECT *
      FROM v_billing_summary
      WHERE payment_status IN ('Pending', 'Partially Paid')
      ORDER BY pending_balance DESC
    `),
    pool.query(`
      SELECT
        r.room_type,
        COUNT(b.bed_id) AS total_beds,
        SUM(CASE WHEN b.status = 'Available' THEN 1 ELSE 0 END) AS available_beds,
        SUM(CASE WHEN b.status = 'Occupied' THEN 1 ELSE 0 END) AS occupied_beds,
        SUM(CASE WHEN b.status = 'Maintenance' THEN 1 ELSE 0 END) AS maintenance_beds
      FROM Rooms r
      LEFT JOIN Beds b ON r.room_id = b.room_id
      GROUP BY r.room_type
      ORDER BY total_beds DESC
    `)
  ]);

  const departmentPatients = Array.isArray(deptStatsResult[0]) ? deptStatsResult[0] : deptStatsResult;

  res.json({
    patientSummary: patientSummary[0],
    monthlyRegistrations,
    monthlyAppointments,
    doctorWiseAppointments,
    departmentPatients,
    monthlyRevenue,
    paymentMethodBreakdown,
    pendingPayments,
    bedOccupancyByType
  });
});

module.exports = {
  getReportsOverview
};
