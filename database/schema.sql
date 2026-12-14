-- ============================================================================
-- MediCare - Hospital Management System
-- Database Schema (MySQL 8.0+ / MariaDB 10.6+ Compatible)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS medicare_hms
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE medicare_hms;

-- Drop existing objects in reverse dependency order for clean re-initialization
SET FOREIGN_KEY_CHECKS = 0;

DROP VIEW IF EXISTS v_patient_appointment_history;
DROP VIEW IF EXISTS v_bed_occupancy_summary;
DROP VIEW IF EXISTS v_billing_summary;

DROP PROCEDURE IF EXISTS sp_register_patient;
DROP PROCEDURE IF EXISTS sp_get_department_stats;

DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Bill_Items;
DROP TABLE IF EXISTS Bills;
DROP TABLE IF EXISTS Admissions;
DROP TABLE IF EXISTS Beds;
DROP TABLE IF EXISTS Rooms;
DROP TABLE IF EXISTS Prescription_Items;
DROP TABLE IF EXISTS Prescriptions;
DROP TABLE IF EXISTS Medical_Records;
DROP TABLE IF EXISTS Appointments;
DROP TABLE IF EXISTS Staff;
DROP TABLE IF EXISTS Doctors;
DROP TABLE IF EXISTS Patients;
DROP TABLE IF EXISTS Users;
DROP TABLE IF EXISTS Departments;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. DEPARTMENTS
-- ============================================================================
CREATE TABLE Departments (
    department_id INT AUTO_INCREMENT PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    head_doctor_name VARCHAR(120),
    floor_location VARCHAR(50),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- 2. USERS (Authentication & Role-Based Access Control)
-- ============================================================================
CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Administrator', 'Staff') NOT NULL DEFAULT 'Staff',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_login DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- ============================================================================
-- 3. PATIENTS
-- ============================================================================
CREATE TABLE Patients (
    patient_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    date_of_birth DATE NOT NULL,
    age INT NOT NULL CHECK (age >= 0 AND age <= 150),
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NULL,
    address TEXT NOT NULL,
    emergency_contact_name VARCHAR(120) NOT NULL,
    emergency_contact_phone VARCHAR(20) NOT NULL,
    registration_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_patients_name (full_name),
    INDEX idx_patients_phone (phone),
    INDEX idx_patients_reg_date (registration_date)
) ENGINE=InnoDB;

-- ============================================================================
-- 4. DOCTORS
-- ============================================================================
CREATE TABLE Doctors (
    doctor_id INT AUTO_INCREMENT PRIMARY KEY,
    doctor_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    department_id INT NOT NULL,
    specialization VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    experience_years INT NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
    consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 500.00 CHECK (consultation_fee >= 0),
    availability_status ENUM('Available', 'On Leave', 'Busy') NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_doctors_department
        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_doctors_name (full_name),
    INDEX idx_doctors_dept (department_id),
    INDEX idx_doctors_status (availability_status)
) ENGINE=InnoDB;

-- ============================================================================
-- 5. STAFF
-- ============================================================================
CREATE TABLE Staff (
    staff_id INT AUTO_INCREMENT PRIMARY KEY,
    staff_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    department_id INT NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    salary DECIMAL(10, 2) NOT NULL CHECK (salary >= 0),
    join_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_staff_department
        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_staff_dept (department_id),
    INDEX idx_staff_name (full_name)
) ENGINE=InnoDB;

-- ============================================================================
-- 6. APPOINTMENTS
-- ============================================================================
CREATE TABLE Appointments (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    appointment_code VARCHAR(20) NOT NULL UNIQUE,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    reason VARCHAR(255) NOT NULL,
    status ENUM('Scheduled', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Scheduled',
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_appointments_patient
        FOREIGN KEY (patient_id) REFERENCES Patients(patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_doctor
        FOREIGN KEY (doctor_id) REFERENCES Doctors(doctor_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_appointments_date (appointment_date),
    INDEX idx_appointments_doctor_slot (doctor_id, appointment_date, appointment_time),
    INDEX idx_appointments_patient (patient_id),
    INDEX idx_appointments_status (status)
) ENGINE=InnoDB;

-- ============================================================================
-- 7. MEDICAL RECORDS
-- ============================================================================
CREATE TABLE Medical_Records (
    record_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    appointment_id INT NULL,
    consultation_date DATE NOT NULL,
    symptoms TEXT NOT NULL,
    diagnosis VARCHAR(255) NOT NULL,
    treatment TEXT NOT NULL,
    vital_signs VARCHAR(255) NULL,
    follow_up_date DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_records_patient
        FOREIGN KEY (patient_id) REFERENCES Patients(patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_records_doctor
        FOREIGN KEY (doctor_id) REFERENCES Doctors(doctor_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_records_appointment
        FOREIGN KEY (appointment_id) REFERENCES Appointments(appointment_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_records_patient (patient_id),
    INDEX idx_records_date (consultation_date)
) ENGINE=InnoDB;

-- ============================================================================
-- 8. PRESCRIPTIONS
-- ============================================================================
CREATE TABLE Prescriptions (
    prescription_id INT AUTO_INCREMENT PRIMARY KEY,
    prescription_code VARCHAR(20) NOT NULL UNIQUE,
    patient_id INT NOT NULL,
    doctor_id INT NOT NULL,
    record_id INT NULL,
    prescribed_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prescriptions_patient
        FOREIGN KEY (patient_id) REFERENCES Patients(patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_prescriptions_doctor
        FOREIGN KEY (doctor_id) REFERENCES Doctors(doctor_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_prescriptions_record
        FOREIGN KEY (record_id) REFERENCES Medical_Records(record_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_prescriptions_patient (patient_id),
    INDEX idx_prescriptions_date (prescribed_date)
) ENGINE=InnoDB;

-- ============================================================================
-- 9. PRESCRIPTION ITEMS (1-to-Many child of Prescriptions)
-- ============================================================================
CREATE TABLE Prescription_Items (
    item_id INT AUTO_INCREMENT PRIMARY KEY,
    prescription_id INT NOT NULL,
    medicine_name VARCHAR(150) NOT NULL,
    dosage VARCHAR(80) NOT NULL,
    frequency VARCHAR(80) NOT NULL,
    duration VARCHAR(80) NOT NULL,
    instructions VARCHAR(255) NULL,
    CONSTRAINT fk_rx_items_prescription
        FOREIGN KEY (prescription_id) REFERENCES Prescriptions(prescription_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_rx_items_rx (prescription_id)
) ENGINE=InnoDB;

-- ============================================================================
-- 10. ROOMS
-- ============================================================================
CREATE TABLE Rooms (
    room_id INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(20) NOT NULL UNIQUE,
    room_type ENUM('General Ward', 'Private Room', 'ICU', 'Emergency') NOT NULL,
    department_id INT NULL,
    floor VARCHAR(30) NOT NULL,
    daily_rate DECIMAL(10, 2) NOT NULL CHECK (daily_rate >= 0),
    description VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rooms_department
        FOREIGN KEY (department_id) REFERENCES Departments(department_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_rooms_type (room_type)
) ENGINE=InnoDB;

-- ============================================================================
-- 11. BEDS
-- ============================================================================
CREATE TABLE Beds (
    bed_id INT AUTO_INCREMENT PRIMARY KEY,
    room_id INT NOT NULL,
    bed_number VARCHAR(20) NOT NULL,
    status ENUM('Available', 'Occupied', 'Maintenance') NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_beds_room
        FOREIGN KEY (room_id) REFERENCES Rooms(room_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT uq_room_bed UNIQUE (room_id, bed_number),
    INDEX idx_beds_status (status)
) ENGINE=InnoDB;

-- ============================================================================
-- 12. ADMISSIONS (Bed Allocation & Discharge Tracking)
-- ============================================================================
CREATE TABLE Admissions (
    admission_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    bed_id INT NOT NULL,
    admitting_doctor_id INT NOT NULL,
    admission_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    discharge_date DATETIME NULL,
    status ENUM('Admitted', 'Discharged') NOT NULL DEFAULT 'Admitted',
    admission_reason VARCHAR(255) NOT NULL,
    discharge_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admissions_patient
        FOREIGN KEY (patient_id) REFERENCES Patients(patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_bed
        FOREIGN KEY (bed_id) REFERENCES Beds(bed_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_doctor
        FOREIGN KEY (admitting_doctor_id) REFERENCES Doctors(doctor_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_admissions_status (status),
    INDEX idx_admissions_patient (patient_id),
    INDEX idx_admissions_bed (bed_id)
) ENGINE=InnoDB;

-- ============================================================================
-- 13. BILLS
-- ============================================================================
CREATE TABLE Bills (
    bill_id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(30) NOT NULL UNIQUE,
    patient_id INT NOT NULL,
    admission_id INT NULL,
    appointment_id INT NULL,
    bill_date DATE NOT NULL DEFAULT (CURRENT_DATE),
    consultation_charges DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (consultation_charges >= 0),
    room_charges DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (room_charges >= 0),
    medicine_charges DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (medicine_charges >= 0),
    other_charges DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (other_charges >= 0),
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (total_amount >= 0),
    paid_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (paid_amount >= 0),
    pending_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00 CHECK (pending_balance >= 0),
    payment_status ENUM('Paid', 'Partially Paid', 'Pending') NOT NULL DEFAULT 'Pending',
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bills_patient
        FOREIGN KEY (patient_id) REFERENCES Patients(patient_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_bills_admission
        FOREIGN KEY (admission_id) REFERENCES Admissions(admission_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_bills_appointment
        FOREIGN KEY (appointment_id) REFERENCES Appointments(appointment_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_bills_patient (patient_id),
    INDEX idx_bills_status (payment_status),
    INDEX idx_bills_date (bill_date)
) ENGINE=InnoDB;

-- ============================================================================
-- 14. BILL ITEMS
-- ============================================================================
CREATE TABLE Bill_Items (
    bill_item_id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    category ENUM('Consultation', 'Room', 'Medicine', 'Other') NOT NULL,
    description VARCHAR(200) NOT NULL,
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    line_total DECIMAL(12, 2) NOT NULL CHECK (line_total >= 0),
    CONSTRAINT fk_bill_items_bill
        FOREIGN KEY (bill_id) REFERENCES Bills(bill_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_bill_items_bill (bill_id)
) ENGINE=InnoDB;

-- ============================================================================
-- 15. PAYMENTS
-- ============================================================================
CREATE TABLE Payments (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    bill_id INT NOT NULL,
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
    payment_method ENUM('Cash', 'Card', 'UPI', 'Bank Transfer', 'Insurance') NOT NULL,
    transaction_reference VARCHAR(100) NULL,
    received_by INT NULL,
    notes VARCHAR(255) NULL,
    CONSTRAINT fk_payments_bill
        FOREIGN KEY (bill_id) REFERENCES Bills(bill_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_payments_user
        FOREIGN KEY (received_by) REFERENCES Users(user_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_payments_bill (bill_id),
    INDEX idx_payments_date (payment_date)
) ENGINE=InnoDB;

-- ============================================================================
-- VIEWS (DBMS Requirement)
-- ============================================================================

-- View 1: Patient Appointment History
CREATE VIEW v_patient_appointment_history AS
SELECT
    a.appointment_id,
    a.appointment_code,
    a.appointment_date,
    a.appointment_time,
    a.status,
    a.reason,
    a.notes,
    p.patient_id,
    p.patient_code,
    p.full_name AS patient_name,
    p.phone AS patient_phone,
    p.gender AS patient_gender,
    d.doctor_id,
    d.doctor_code,
    d.full_name AS doctor_name,
    d.specialization,
    d.consultation_fee,
    dept.department_id,
    dept.department_name
FROM Appointments a
INNER JOIN Patients p ON a.patient_id = p.patient_id
INNER JOIN Doctors d ON a.doctor_id = d.doctor_id
INNER JOIN Departments dept ON d.department_id = dept.department_id;

-- View 2: Bed Occupancy Summary
CREATE VIEW v_bed_occupancy_summary AS
SELECT
    b.bed_id,
    b.bed_number,
    b.status AS bed_status,
    r.room_id,
    r.room_number,
    r.room_type,
    r.floor,
    r.daily_rate,
    dept.department_name,
    adm.admission_id,
    adm.admission_date,
    adm.admission_reason,
    p.patient_id,
    p.patient_code,
    p.full_name AS patient_name,
    doc.full_name AS admitting_doctor_name
FROM Beds b
INNER JOIN Rooms r ON b.room_id = r.room_id
LEFT JOIN Departments dept ON r.department_id = dept.department_id
LEFT JOIN Admissions adm ON b.bed_id = adm.bed_id AND adm.status = 'Admitted'
LEFT JOIN Patients p ON adm.patient_id = p.patient_id
LEFT JOIN Doctors doc ON adm.admitting_doctor_id = doc.doctor_id;

-- View 3: Billing Summary
CREATE VIEW v_billing_summary AS
SELECT
    b.bill_id,
    b.invoice_number,
    b.bill_date,
    b.consultation_charges,
    b.room_charges,
    b.medicine_charges,
    b.other_charges,
    b.total_amount,
    b.paid_amount,
    b.pending_balance,
    b.payment_status,
    p.patient_id,
    p.patient_code,
    p.full_name AS patient_name,
    p.phone AS patient_phone
FROM Bills b
INNER JOIN Patients p ON b.patient_id = p.patient_id;

-- ============================================================================
-- STORED PROCEDURES & TRIGGERS
-- ============================================================================
DELIMITER //

-- Trigger 1: Prevent conflicting appointments for the same doctor on INSERT
CREATE TRIGGER trg_prevent_double_booking
BEFORE INSERT ON Appointments
FOR EACH ROW
BEGIN
    IF NEW.status <> 'Cancelled' THEN
        IF EXISTS (
            SELECT 1 FROM Appointments
            WHERE doctor_id = NEW.doctor_id
              AND appointment_date = NEW.appointment_date
              AND appointment_time = NEW.appointment_time
              AND status <> 'Cancelled'
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Conflicting appointment: Doctor already has an active appointment at this date and time.';
        END IF;
    END IF;
END //

-- Trigger 2: Prevent conflicting appointments on UPDATE
CREATE TRIGGER trg_prevent_double_booking_update
BEFORE UPDATE ON Appointments
FOR EACH ROW
BEGIN
    IF NEW.status <> 'Cancelled' THEN
        IF EXISTS (
            SELECT 1 FROM Appointments
            WHERE doctor_id = NEW.doctor_id
              AND appointment_date = NEW.appointment_date
              AND appointment_time = NEW.appointment_time
              AND status <> 'Cancelled'
              AND appointment_id <> NEW.appointment_id
        ) THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Conflicting appointment: Doctor already has an active appointment at this date and time.';
        END IF;
    END IF;
END //

-- Trigger 3: Automatically mark bed Occupied when patient is admitted
CREATE TRIGGER trg_admission_bed_occupied
AFTER INSERT ON Admissions
FOR EACH ROW
BEGIN
    IF NEW.status = 'Admitted' THEN
        UPDATE Beds
        SET status = 'Occupied'
        WHERE bed_id = NEW.bed_id;
    END IF;
END //

-- Trigger 4: Automatically mark bed Available when patient is discharged
CREATE TRIGGER trg_discharge_bed_available
AFTER UPDATE ON Admissions
FOR EACH ROW
BEGIN
    IF OLD.status = 'Admitted' AND NEW.status = 'Discharged' THEN
        UPDATE Beds
        SET status = 'Available'
        WHERE bed_id = NEW.bed_id;
    END IF;
END //

-- Trigger 5: Automatically recalculate bill paid_amount, pending_balance & payment_status on payment insert
CREATE TRIGGER trg_payment_update_bill
AFTER INSERT ON Payments
FOR EACH ROW
BEGIN
    DECLARE v_total DECIMAL(12, 2);
    DECLARE v_paid DECIMAL(12, 2);
    DECLARE v_pending DECIMAL(12, 2);

    SELECT total_amount INTO v_total FROM Bills WHERE bill_id = NEW.bill_id;
    SELECT COALESCE(SUM(amount), 0.00) INTO v_paid FROM Payments WHERE bill_id = NEW.bill_id;
    SET v_pending = GREATEST(v_total - v_paid, 0.00);

    UPDATE Bills
    SET paid_amount = v_paid,
        pending_balance = v_pending,
        payment_status = CASE
            WHEN v_pending <= 0.00 THEN 'Paid'
            WHEN v_paid > 0.00 THEN 'Partially Paid'
            ELSE 'Pending'
        END
    WHERE bill_id = NEW.bill_id;
END //

-- Stored Procedure 1: Register Patient with auto-generated code and calculated age
CREATE PROCEDURE sp_register_patient(
    IN p_full_name VARCHAR(120),
    IN p_gender VARCHAR(10),
    IN p_date_of_birth DATE,
    IN p_blood_group VARCHAR(5),
    IN p_phone VARCHAR(20),
    IN p_email VARCHAR(120),
    IN p_address TEXT,
    IN p_emergency_contact_name VARCHAR(120),
    IN p_emergency_contact_phone VARCHAR(20),
    IN p_registration_date DATE
)
BEGIN
    DECLARE v_next_num INT;
    DECLARE v_code VARCHAR(20);
    DECLARE v_age INT;
    DECLARE v_reg_date DATE;

    SET v_reg_date = COALESCE(p_registration_date, CURRENT_DATE);
    SET v_age = TIMESTAMPDIFF(YEAR, p_date_of_birth, CURRENT_DATE);
    IF v_age < 0 THEN
        SET v_age = 0;
    END IF;

    SELECT COALESCE(MAX(patient_id), 0) + 1001 INTO v_next_num FROM Patients;
    SET v_code = CONCAT('PAT-', v_next_num);

    INSERT INTO Patients (
        patient_code, full_name, gender, date_of_birth, age, blood_group,
        phone, email, address, emergency_contact_name, emergency_contact_phone, registration_date
    ) VALUES (
        v_code, p_full_name, p_gender, p_date_of_birth, v_age, p_blood_group,
        p_phone, p_email, p_address, p_emergency_contact_name, p_emergency_contact_phone, v_reg_date
    );

    SELECT * FROM Patients WHERE patient_id = LAST_INSERT_ID();
END //

-- Stored Procedure 2: Department Operational Summary
CREATE PROCEDURE sp_get_department_stats()
BEGIN
    SELECT
        dept.department_id,
        dept.department_name,
        COUNT(DISTINCT doc.doctor_id) AS total_doctors,
        COUNT(DISTINCT stf.staff_id) AS total_staff,
        COUNT(DISTINCT app.appointment_id) AS total_appointments,
        COUNT(DISTINCT app.patient_id) AS unique_patients
    FROM Departments dept
    LEFT JOIN Doctors doc ON dept.department_id = doc.department_id
    LEFT JOIN Staff stf ON dept.department_id = stf.department_id
    LEFT JOIN Appointments app ON doc.doctor_id = app.doctor_id
    GROUP BY dept.department_id, dept.department_name
    ORDER BY total_appointments DESC, dept.department_name ASC;
END //

DELIMITER ;
