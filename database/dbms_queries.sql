-- ============================================================================
-- MediCare - Hospital Management System
-- DBMS Academic Demonstration Queries (database/dbms_queries.sql)
-- Demonstrates: DDL, DML, DQL, Joins, Aggregates, GROUP BY / HAVING,
-- Subqueries, Views, Stored Procedures, Triggers, Transactions, Constraints
-- ============================================================================

USE medicare_hms;

-- ============================================================================
-- 1. DDL (Data Definition Language): CREATE, ALTER, DROP
-- ============================================================================
-- Example: Creating a temporary audit log table, altering it, and dropping it
CREATE TABLE IF NOT EXISTS Audit_Logs_Demo (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    entity_name VARCHAR(50) NOT NULL,
    action_type VARCHAR(30) NOT NULL,
    performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

ALTER TABLE Audit_Logs_Demo
    ADD COLUMN performed_by VARCHAR(80) NULL AFTER action_type;

DROP TABLE IF EXISTS Audit_Logs_Demo;


-- ============================================================================
-- 2. DML (Data Manipulation Language): INSERT, UPDATE, DELETE
-- ============================================================================
-- Example: Insert a temporary department, update its floor, then remove it
INSERT INTO Departments (department_name, description, head_doctor_name, floor_location, phone)
VALUES ('Ophthalmology Demo', 'Eye care and vision clinic', 'Dr. Demo Specialist', '3rd Floor', '555-0199');

UPDATE Departments
SET floor_location = '4th Floor, Wing B'
WHERE department_name = 'Ophthalmology Demo';

DELETE FROM Departments
WHERE department_name = 'Ophthalmology Demo';


-- ============================================================================
-- 3. DQL (Data Query Language): SELECT with Filtering, Sorting & Aliases
-- ============================================================================
SELECT
    patient_code AS Code,
    full_name AS PatientName,
    gender,
    age,
    blood_group,
    phone,
    registration_date
FROM Patients
WHERE gender IN ('Male', 'Female') AND age >= 18
ORDER BY registration_date DESC, full_name ASC
LIMIT 10;


-- ============================================================================
-- 4. JOINS: INNER JOIN and LEFT JOIN
-- ============================================================================
-- 4A. INNER JOIN: Detailed appointment schedule with patient, doctor & department
SELECT
    a.appointment_code,
    a.appointment_date,
    a.appointment_time,
    a.status,
    p.full_name AS patient_name,
    d.full_name AS doctor_name,
    dept.department_name
FROM Appointments a
INNER JOIN Patients p ON a.patient_id = p.patient_id
INNER JOIN Doctors d ON a.doctor_id = d.doctor_id
INNER JOIN Departments dept ON d.department_id = dept.department_id
ORDER BY a.appointment_date DESC, a.appointment_time ASC;

-- 4B. LEFT JOIN: All departments and their doctors (including departments with 0 doctors)
SELECT
    dept.department_name,
    dept.floor_location,
    d.doctor_code,
    d.full_name AS doctor_name,
    d.specialization,
    d.availability_status
FROM Departments dept
LEFT JOIN Doctors d ON dept.department_id = d.department_id
ORDER BY dept.department_name, d.full_name;

-- 4C. LEFT JOIN: All beds with current active admission & patient (if occupied)
SELECT
    r.room_number,
    r.room_type,
    b.bed_number,
    b.status AS bed_status,
    p.full_name AS admitted_patient,
    adm.admission_date
FROM Beds b
INNER JOIN Rooms r ON b.room_id = r.room_id
LEFT JOIN Admissions adm ON b.bed_id = adm.bed_id AND adm.status = 'Admitted'
LEFT JOIN Patients p ON adm.patient_id = p.patient_id
ORDER BY r.room_number, b.bed_number;


-- ============================================================================
-- 5. AGGREGATE FUNCTIONS: COUNT, SUM, AVG, MIN, MAX
-- ============================================================================
SELECT
    COUNT(*) AS total_bills,
    SUM(total_amount) AS total_billed_amount,
    SUM(paid_amount) AS total_collected_revenue,
    SUM(pending_balance) AS total_pending_balance,
    ROUND(AVG(total_amount), 2) AS avg_bill_amount,
    MIN(total_amount) AS smallest_bill,
    MAX(total_amount) AS largest_bill
FROM Bills;


-- ============================================================================
-- 6. GROUP BY and HAVING
-- ============================================================================
-- 6A. Department-wise appointment load (only departments with at least 2 appointments)
SELECT
    dept.department_name,
    COUNT(a.appointment_id) AS total_appointments,
    SUM(CASE WHEN a.status = 'Completed' THEN 1 ELSE 0 END) AS completed_count,
    SUM(CASE WHEN a.status = 'Scheduled' THEN 1 ELSE 0 END) AS scheduled_count
FROM Departments dept
INNER JOIN Doctors d ON dept.department_id = d.department_id
INNER JOIN Appointments a ON d.doctor_id = a.doctor_id
GROUP BY dept.department_id, dept.department_name
HAVING COUNT(a.appointment_id) >= 2
ORDER BY total_appointments DESC;

-- 6B. Doctor-wise revenue potential from completed appointments
SELECT
    d.doctor_code,
    d.full_name AS doctor_name,
    COUNT(a.appointment_id) AS completed_visits,
    d.consultation_fee,
    COUNT(a.appointment_id) * d.consultation_fee AS consultation_revenue
FROM Doctors d
INNER JOIN Appointments a ON d.doctor_id = a.doctor_id
WHERE a.status = 'Completed'
GROUP BY d.doctor_id, d.doctor_code, d.full_name, d.consultation_fee
HAVING completed_visits >= 1
ORDER BY consultation_revenue DESC;


-- ============================================================================
-- 7. SUBQUERIES (Scalar, IN, EXISTS, Correlated)
-- ============================================================================
-- 7A. Scalar Subquery: Doctors earning a consultation fee above hospital average
SELECT
    doctor_code,
    full_name,
    specialization,
    consultation_fee
FROM Doctors
WHERE consultation_fee > (SELECT AVG(consultation_fee) FROM Doctors)
ORDER BY consultation_fee DESC;

-- 7B. IN Subquery: Patients who have pending or partially paid bills
SELECT
    patient_code,
    full_name,
    phone
FROM Patients
WHERE patient_id IN (
    SELECT DISTINCT patient_id
    FROM Bills
    WHERE payment_status IN ('Pending', 'Partially Paid')
);

-- 7C. EXISTS Correlated Subquery: Patients who have been admitted at least once
SELECT
    p.patient_code,
    p.full_name,
    p.blood_group
FROM Patients p
WHERE EXISTS (
    SELECT 1
    FROM Admissions adm
    WHERE adm.patient_id = p.patient_id
);


-- ============================================================================
-- 8. VIEWS (Defined in schema.sql)
-- ============================================================================
SELECT * FROM v_patient_appointment_history
ORDER BY appointment_date DESC
LIMIT 10;

SELECT * FROM v_bed_occupancy_summary
ORDER BY room_number, bed_number;

SELECT * FROM v_billing_summary
WHERE payment_status <> 'Paid';


-- ============================================================================
-- 9. STORED PROCEDURES (Defined in schema.sql)
-- ============================================================================
CALL sp_get_department_stats();


-- ============================================================================
-- 10. TRIGGERS (Defined in schema.sql)
-- ============================================================================
-- List all triggers created in medicare_hms
SHOW TRIGGERS FROM medicare_hms;

-- Trigger summary:
-- 1. trg_prevent_double_booking        : Prevents doctor double-booking on INSERT
-- 2. trg_prevent_double_booking_update : Prevents doctor double-booking on UPDATE
-- 3. trg_admission_bed_occupied        : Marks bed 'Occupied' upon admission INSERT
-- 4. trg_discharge_bed_available       : Marks bed 'Available' upon admission discharge UPDATE
-- 5. trg_payment_update_bill           : Recalculates bill paid_amount, pending_balance & status


-- ============================================================================
-- 11. TRANSACTIONS (ACID Atomicity Demo)
-- ============================================================================
-- Atomic bill + line-item creation (rolled back at end so seed data stays clean)
START TRANSACTION;

INSERT INTO Bills (
    invoice_number, patient_id, bill_date,
    consultation_charges, room_charges, medicine_charges, other_charges,
    total_amount, paid_amount, pending_balance, payment_status, notes
) VALUES (
    'INV-DEMO-9999', 1, CURRENT_DATE,
    800.00, 0.00, 450.00, 200.00,
    1450.00, 0.00, 1450.00, 'Pending', 'Transaction demonstration bill'
);

SET @demo_bill_id = LAST_INSERT_ID();

INSERT INTO Bill_Items (bill_id, category, description, quantity, unit_price, line_total)
VALUES
    (@demo_bill_id, 'Consultation', 'Specialist Consultation', 1, 800.00, 800.00),
    (@demo_bill_id, 'Medicine', 'Prescribed Medication Pack', 1, 450.00, 450.00),
    (@demo_bill_id, 'Other', 'Lab Screening Fee', 1, 200.00, 200.00);

ROLLBACK;


-- ============================================================================
-- 12. CONSTRAINTS & NORMALIZATION VERIFICATION
-- ============================================================================
-- Inspect foreign key relationships in INFORMATION_SCHEMA
SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'medicare_hms'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;
