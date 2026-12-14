-- ============================================================================
-- MediCare - Hospital Management System
-- Sample Seed Data (database/seed.sql)
-- ============================================================================

USE medicare_hms;

-- 1. DEPARTMENTS (7 Departments)
INSERT INTO Departments (department_name, description, head_doctor_name, floor_location, phone) VALUES
('Cardiology', 'Diagnosis and treatment of cardiovascular diseases and heart conditions.', 'Dr. Rajeshwar Rao', '2nd Floor, Wing A', '040-2345-1001'),
('Neurology', 'Comprehensive care for brain, spine, and nervous system disorders.', 'Dr. Meera Krishnan', '3rd Floor, Wing A', '040-2345-1002'),
('Orthopedics', 'Bone, joint, ligament, and musculoskeletal trauma and surgery.', 'Dr. Vikramaditya Sen', '2nd Floor, Wing B', '040-2345-1003'),
('Pediatrics', 'Specialized healthcare for infants, children, and adolescents.', 'Dr. Ananya Deshmukh', '1st Floor, Wing B', '040-2345-1004'),
('Dermatology', 'Clinical skin, hair, and nail care and aesthetic treatments.', 'Dr. Priya Nair', '1st Floor, Wing A', '040-2345-1005'),
('General Medicine', 'Primary adult internal medicine, chronic disease management, and diagnostics.', 'Dr. Arvind Kulkarni', 'Ground Floor, Wing A', '040-2345-1006'),
('Emergency Medicine', '24/7 acute trauma, critical care triage, and resuscitation unit.', 'Dr. Siddharth Verma', 'Ground Floor, Trauma Bay', '040-2345-1007');

-- 2. USERS (Demo Accounts - Password hashes generated with bcrypt rounds=10)
-- Admin account: username 'admin' | password documented in README.md
-- Staff accounts: username 'reception' & 'billing_staff' | password documented in README.md
INSERT INTO Users (username, full_name, email, password_hash, role, is_active) VALUES
('admin', 'Dr. Kavita Sharma (Medical Director)', 'admin@medicare.org', '$2b$10$oMMdnu8mCoW5n7yKLnPtrub5ddG39LFs.fUeh.n3WxQLtJA/8Aana', 'Administrator', TRUE),
('reception', 'Neha Gupta (Front Desk Lead)', 'reception@medicare.org', '$2b$10$UpPOVgPDscr/UdCqvVyx9e8cpy1rpwAQTu5yFf21mwmxGkjtlF4aK', 'Staff', TRUE),
('billing_staff', 'Rohan Mehta (Billing Coordinator)', 'billing@medicare.org', '$2b$10$UpPOVgPDscr/UdCqvVyx9e8cpy1rpwAQTu5yFf21mwmxGkjtlF4aK', 'Staff', TRUE);

-- 3. DOCTORS (10 Doctors)
INSERT INTO Doctors (doctor_code, full_name, department_id, specialization, phone, email, experience_years, consultation_fee, availability_status) VALUES
('DOC-101', 'Dr. Rajeshwar Rao', 1, 'Interventional Cardiology', '9845011001', 'rajeshwar.rao@medicare.org', 18, 1200.00, 'Available'),
('DOC-102', 'Dr. Sunita Bansal', 1, 'Non-Invasive Cardiology', '9845011002', 'sunita.bansal@medicare.org', 11, 950.00, 'Available'),
('DOC-103', 'Dr. Meera Krishnan', 2, 'Clinical Neurology & Stroke', '9845011003', 'meera.krishnan@medicare.org', 15, 1100.00, 'Available'),
('DOC-104', 'Dr. Vikramaditya Sen', 3, 'Joint Replacement & Spine', '9845011004', 'vikram.sen@medicare.org', 14, 1000.00, 'Busy'),
('DOC-105', 'Dr. Karthik Reddy', 3, 'Sports Orthopedics', '9845011005', 'karthik.reddy@medicare.org', 8, 800.00, 'Available'),
('DOC-106', 'Dr. Ananya Deshmukh', 4, 'Neonatology & Pediatrics', '9845011006', 'ananya.deshmukh@medicare.org', 12, 750.00, 'Available'),
('DOC-107', 'Dr. Priya Nair', 5, 'Clinical Dermatology', '9845011007', 'priya.nair@medicare.org', 9, 700.00, 'Available'),
('DOC-108', 'Dr. Arvind Kulkarni', 6, 'Internal Medicine & Diabetology', '9845011008', 'arvind.kulkarni@medicare.org', 20, 650.00, 'Available'),
('DOC-109', 'Dr. Farah Siddiqui', 6, 'Preventive & Family Medicine', '9845011009', 'farah.siddiqui@medicare.org', 7, 600.00, 'On Leave'),
('DOC-110', 'Dr. Siddharth Verma', 7, 'Emergency & Trauma Care', '9845011010', 'siddharth.verma@medicare.org', 13, 900.00, 'Available');

-- 4. PATIENTS (16 Patients across recent months for analytics)
INSERT INTO Patients (patient_code, full_name, gender, date_of_birth, age, blood_group, phone, email, address, emergency_contact_name, emergency_contact_phone, registration_date) VALUES
('PAT-1001', 'Aarav Malhotra', 'Male', '1988-04-12', 38, 'O+', '9811220001', 'aarav.m@example.com', '14 Jubilee Hills, Hyderabad', 'Ritu Malhotra', '9811229001', DATE_SUB(CURRENT_DATE, INTERVAL 150 DAY)),
('PAT-1002', 'Sneha Iyer', 'Female', '1993-09-23', 33, 'A+', '9811220002', 'sneha.iyer@example.com', '42 Indiranagar, Bengaluru', 'Ramesh Iyer', '9811229002', DATE_SUB(CURRENT_DATE, INTERVAL 142 DAY)),
('PAT-1003', 'Mohammed Tariq', 'Male', '1975-01-18', 51, 'B+', '9811220003', 'm.tariq@example.com', '8 Banjara Hills, Hyderabad', 'Zainab Tariq', '9811229003', DATE_SUB(CURRENT_DATE, INTERVAL 120 DAY)),
('PAT-1004', 'Lakshmi Narayanan', 'Female', '1964-06-30', 62, 'AB+', '9811220004', 'lakshmi.n@example.com', '27 Adyar, Chennai', 'Subramanian N.', '9811229004', DATE_SUB(CURRENT_DATE, INTERVAL 110 DAY)),
('PAT-1005', 'Rohan Chatterjee', 'Male', '1998-11-05', 28, 'O-', '9811220005', 'rohan.c@example.com', '19 Salt Lake, Kolkata', 'Amit Chatterjee', '9811229005', DATE_SUB(CURRENT_DATE, INTERVAL 95 DAY)),
('PAT-1006', 'Divya Joshi', 'Female', '1990-02-14', 36, 'B-', '9811220006', 'divya.j@example.com', '55 Kothrud, Pune', 'Suresh Joshi', '9811229006', DATE_SUB(CURRENT_DATE, INTERVAL 80 DAY)),
('PAT-1007', 'Karanveer Singh', 'Male', '1982-08-09', 44, 'A+', '9811220007', 'karan.singh@example.com', '31 Sector 17, Chandigarh', 'Harpreet Kaur', '9811229007', DATE_SUB(CURRENT_DATE, INTERVAL 68 DAY)),
('PAT-1008', 'Anjali Menon', 'Female', '2016-05-21', 10, 'O+', '9811220008', 'menon.family@example.com', '12 Panampilly Nagar, Kochi', 'Deepak Menon', '9811229008', DATE_SUB(CURRENT_DATE, INTERVAL 54 DAY)),
('PAT-1009', 'Prakash Hegde', 'Male', '1959-12-03', 67, 'A-', '9811220009', 'prakash.h@example.com', '76 Malleswaram, Bengaluru', 'Suma Hegde', '9811229009', DATE_SUB(CURRENT_DATE, INTERVAL 40 DAY)),
('PAT-1010', 'Nisha Kapoor', 'Female', '1995-07-17', 31, 'B+', '9811220010', 'nisha.k@example.com', '104 Saket, New Delhi', 'Rajiv Kapoor', '9811229010', DATE_SUB(CURRENT_DATE, INTERVAL 31 DAY)),
('PAT-1011', 'Devansh Patel', 'Male', '2019-03-11', 7, 'AB-', '9811220011', 'patel.home@example.com', '22 Navrangpura, Ahmedabad', 'Kiran Patel', '9811229011', DATE_SUB(CURRENT_DATE, INTERVAL 21 DAY)),
('PAT-1012', 'Pooja Deshpande', 'Female', '1985-10-28', 41, 'O+', '9811220012', 'pooja.d@example.com', '9 Shivaji Nagar, Pune', 'Nikhil Deshpande', '9811229012', DATE_SUB(CURRENT_DATE, INTERVAL 14 DAY)),
('PAT-1013', 'Vikrant Oberoi', 'Male', '1979-01-25', 47, 'B+', '9811220013', 'vikrant.o@example.com', '63 Powai, Mumbai', 'Megha Oberoi', '9811229013', DATE_SUB(CURRENT_DATE, INTERVAL 9 DAY)),
('PAT-1014', 'Shruti Verma', 'Female', '2001-08-19', 25, 'A+', '9811220014', 'shruti.v@example.com', '38 Gomti Nagar, Lucknow', 'Alok Verma', '9811229014', DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY)),
('PAT-1015', 'Harish Nambiar', 'Male', '1971-04-02', 55, 'O+', '9811220015', 'harish.n@example.com', '44 Madhapur, Hyderabad', 'Geetha Nambiar', '9811229015', DATE_SUB(CURRENT_DATE, INTERVAL 2 DAY)),
('PAT-1016', 'Meenakshi Sundaram', 'Female', '1968-11-15', 58, 'A+', '9811220016', 'meenakshi.s@example.com', '17 Anna Nagar, Chennai', 'Karthik Sundaram', '9811229016', CURRENT_DATE);

-- 5. STAFF (8 Staff Members)
INSERT INTO Staff (staff_code, full_name, designation, department_id, phone, email, salary, join_date, status) VALUES
('STF-101', 'Neha Gupta', 'Senior Front Desk Executive', 6, '9845022001', 'neha.gupta@medicare.org', 38000.00, '2023-03-15', 'Active'),
('STF-102', 'Rohan Mehta', 'Billing & Insurance Officer', 6, '9845022002', 'rohan.mehta@medicare.org', 42000.00, '2022-07-10', 'Active'),
('STF-103', 'Sister Mary Thomas', 'Head ICU Nurse', 7, '9845022003', 'mary.thomas@medicare.org', 54000.00, '2021-01-20', 'Active'),
('STF-104', 'Deepak Yadav', 'Radiology & Cath Lab Tech', 1, '9845022004', 'deepak.yadav@medicare.org', 45000.00, '2023-08-01', 'Active'),
('STF-105', 'Kavya Shetty', 'Pediatric Staff Nurse', 4, '9845022005', 'kavya.shetty@medicare.org', 36000.00, '2024-02-12', 'Active'),
('STF-106', 'Manoj Tiwari', 'Physiotherapy Assistant', 3, '9845022006', 'manoj.tiwari@medicare.org', 34000.00, '2024-05-18', 'Active'),
('STF-107', 'Swati Bhardwaj', 'Neuro Diagnostic Technician', 2, '9845022007', 'swati.b@medicare.org', 43500.00, '2022-11-05', 'Active'),
('STF-108', 'Sandeep Kumar', 'Pharmacy Store Coordinator', 6, '9845022008', 'sandeep.k@medicare.org', 32000.00, '2023-09-25', 'Active');

-- 6. APPOINTMENTS (18 Appointments across past months and CURRENT_DATE, no conflicts)
INSERT INTO Appointments (appointment_code, patient_id, doctor_id, appointment_date, appointment_time, reason, status, notes) VALUES
('APT-1001', 1, 1, DATE_SUB(CURRENT_DATE, INTERVAL 60 DAY), '09:30:00', 'Chest discomfort & ECG screening', 'Completed', 'ECG normal, advised lipid profile.'),
('APT-1002', 2, 7, DATE_SUB(CURRENT_DATE, INTERVAL 52 DAY), '10:30:00', 'Persistent skin allergy', 'Completed', 'Prescribed topical corticosteroid.'),
('APT-1003', 3, 3, DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY), '11:00:00', 'Chronic migraine episodes', 'Completed', 'MRI scheduled and preventive meds started.'),
('APT-1004', 4, 4, DATE_SUB(CURRENT_DATE, INTERVAL 38 DAY), '14:00:00', 'Right knee osteoarthritis pain', 'Completed', 'Recommended physiotherapy & knee brace.'),
('APT-1005', 5, 8, DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY), '10:00:00', 'Annual diabetes follow-up', 'Completed', 'HbA1c 6.8%, continue metformin.'),
('APT-1006', 6, 2, DATE_SUB(CURRENT_DATE, INTERVAL 24 DAY), '15:30:00', 'Palpitations & hypertension review', 'Completed', '24-hour Holter monitoring ordered.'),
('APT-1007', 7, 5, DATE_SUB(CURRENT_DATE, INTERVAL 18 DAY), '12:00:00', 'Shoulder ligament sprain', 'Completed', 'Advised rest and cold compress.'),
('APT-1008', 8, 6, DATE_SUB(CURRENT_DATE, INTERVAL 12 DAY), '09:00:00', 'High fever & seasonal cough', 'Completed', 'Viral fever resolved after 3 days.'),
('APT-1009', 9, 1, DATE_SUB(CURRENT_DATE, INTERVAL 8 DAY), '11:30:00', 'Post-angioplasty checkup', 'Completed', 'Vitals stable, continue dual antiplatelet.'),
('APT-1010', 10, 7, DATE_SUB(CURRENT_DATE, INTERVAL 5 DAY), '16:00:00', 'Acne & dermatology consult', 'Cancelled', 'Patient requested reschedule.'),
('APT-1011', 11, 6, DATE_SUB(CURRENT_DATE, INTERVAL 3 DAY), '10:30:00', 'Routine pediatric vaccination', 'Completed', 'Booster administered without reaction.'),
('APT-1012', 12, 8, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), '11:00:00', 'Thyroid profile evaluation', 'Completed', 'TSH slightly elevated, dose adjusted.'),
('APT-1013', 13, 1, CURRENT_DATE, '09:30:00', 'Cardiac stress test review', 'Scheduled', 'Fasting lipid report ready.'),
('APT-1014', 14, 7, CURRENT_DATE, '10:30:00', 'Eczema flare-up consultation', 'Scheduled', 'First visit to dermatology.'),
('APT-1015', 15, 3, CURRENT_DATE, '11:30:00', 'Dizziness & vertigo assessment', 'Scheduled', 'Check cervical spine and BP.'),
('APT-1016', 16, 4, CURRENT_DATE, '14:30:00', 'Lower back radiculopathy', 'Scheduled', 'Bring previous X-ray films.'),
('APT-1017', 1, 8, DATE_ADD(CURRENT_DATE, INTERVAL 2 DAY), '10:00:00', 'Quarterly wellness checkup', 'Scheduled', 'Routine blood panel.'),
('APT-1018', 2, 2, DATE_ADD(CURRENT_DATE, INTERVAL 4 DAY), '15:00:00', 'Blood pressure monitoring', 'Scheduled', 'Follow-up after medication adjustment.');

-- 7. MEDICAL RECORDS (10 Records)
INSERT INTO Medical_Records (patient_id, doctor_id, appointment_id, consultation_date, symptoms, diagnosis, treatment, vital_signs, follow_up_date) VALUES
(1, 1, 1, DATE_SUB(CURRENT_DATE, INTERVAL 60 DAY), 'Mild chest tightness during brisk walking', 'Borderline Dyslipidemia & Effort Angina Rule-out', 'Atorvastatin 20mg nightly, low-sodium diet, cardiac walk test', 'BP: 130/84 mmHg, HR: 76 bpm, SpO2: 99%', DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)),
(2, 7, 2, DATE_SUB(CURRENT_DATE, INTERVAL 52 DAY), 'Itchy erythematous patches on forearms', 'Allergic Contact Dermatitis', 'Mometasone cream BD + Cetirizine 10mg HS for 10 days', 'BP: 116/74 mmHg, Temp: 98.4 F', DATE_SUB(CURRENT_DATE, INTERVAL 38 DAY)),
(3, 3, 3, DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY), 'Throbbing unilateral headache with photophobia', 'Migraine without Aura', 'Sumatriptan PRN + Propranolol 40mg OD prophylaxis', 'BP: 122/78 mmHg, HR: 72 bpm', DATE_SUB(CURRENT_DATE, INTERVAL 15 DAY)),
(4, 4, 4, DATE_SUB(CURRENT_DATE, INTERVAL 38 DAY), 'Bilateral knee stiffness and crepitus', 'Grade II Osteoarthritis Right Knee', 'Physiotherapy 3x/week, Glucosamine + Aceclofenac SOS', 'BP: 138/86 mmHg, BMI: 27.4', DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY)),
(5, 8, 5, DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY), 'Fatigue, mild polydipsia', 'Type 2 Diabetes Mellitus (Controlled)', 'Metformin 500mg BD, dietary counseling', 'BP: 120/80 mmHg, FBS: 118 mg/dL', DATE_ADD(CURRENT_DATE, INTERVAL 60 DAY)),
(6, 2, 6, DATE_SUB(CURRENT_DATE, INTERVAL 24 DAY), 'Intermittent palpitations and anxiety', 'Essential Hypertension Stage 1', 'Telmisartan 40mg OD, Holter ECG evaluation', 'BP: 144/92 mmHg, HR: 88 bpm', DATE_ADD(CURRENT_DATE, INTERVAL 14 DAY)),
(7, 5, 7, DATE_SUB(CURRENT_DATE, INTERVAL 18 DAY), 'Pain and restricted abduction in right shoulder', 'Rotator Cuff Tendinitis', 'Shoulder immobilizer, NSAID gel, gentle pendulum exercises', 'BP: 124/78 mmHg, SpO2: 99%', DATE_ADD(CURRENT_DATE, INTERVAL 7 DAY)),
(8, 6, 8, DATE_SUB(CURRENT_DATE, INTERVAL 12 DAY), 'Fever 101.8F, dry cough, rhinorrhea', 'Acute Viral Upper Respiratory Infection', 'Paracetamol syrup SOS, hydration, steam inhalation', 'Temp: 101.8 F, HR: 102 bpm, SpO2: 98%', NULL),
(9, 1, 9, DATE_SUB(CURRENT_DATE, INTERVAL 8 DAY), 'Routine post-PCI evaluation, no dyspnea', 'Coronary Artery Disease (Post-PTCA Stable)', 'Continue Clopidogrel 75mg + Aspirin 75mg + Rosuvastatin 20mg', 'BP: 126/78 mmHg, HR: 68 bpm, SpO2: 98%', DATE_ADD(CURRENT_DATE, INTERVAL 30 DAY)),
(12, 8, 12, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), 'Weight gain and morning lethargy', 'Subclinical Hypothyroidism', 'Levothyroxine 50mcg empty stomach daily', 'BP: 118/76 mmHg, TSH: 7.4 mIU/L', DATE_ADD(CURRENT_DATE, INTERVAL 45 DAY));

-- 8. PRESCRIPTIONS (8 Prescriptions) & PRESCRIPTION ITEMS
INSERT INTO Prescriptions (prescription_code, patient_id, doctor_id, record_id, prescribed_date, notes) VALUES
('RX-1001', 1, 1, 1, DATE_SUB(CURRENT_DATE, INTERVAL 60 DAY), 'Take lipid-lowering medication after dinner.'),
('RX-1002', 2, 7, 2, DATE_SUB(CURRENT_DATE, INTERVAL 52 DAY), 'Avoid harsh soaps and direct sun exposure.'),
('RX-1003', 3, 3, 3, DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY), 'Maintain headache trigger diary.'),
('RX-1004', 4, 4, 4, DATE_SUB(CURRENT_DATE, INTERVAL 38 DAY), 'Combine with daily quadriceps strengthening.'),
('RX-1005', 5, 8, 5, DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY), 'Monitor fasting glucose twice weekly.'),
('RX-1006', 6, 2, 6, DATE_SUB(CURRENT_DATE, INTERVAL 24 DAY), 'Check home blood pressure every morning.'),
('RX-1007', 9, 1, 9, DATE_SUB(CURRENT_DATE, INTERVAL 8 DAY), 'Do not miss antiplatelet doses.'),
('RX-1008', 12, 8, 10, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), 'Take tablet 30 minutes before breakfast.');

INSERT INTO Prescription_Items (prescription_id, medicine_name, dosage, frequency, duration, instructions) VALUES
(1, 'Atorvastatin', '20 mg', 'Once daily (Night)', '30 days', 'Take after dinner'),
(1, 'Ecosprin', '75 mg', 'Once daily (Afternoon)', '30 days', 'Take with water after lunch'),
(2, 'Mometasone Furoate Cream', '0.1% w/w', 'Twice daily', '10 days', 'Apply thin layer on affected area'),
(2, 'Cetirizine', '10 mg', 'Once daily (Night)', '10 days', 'May cause mild drowsiness'),
(3, 'Propranolol', '40 mg', 'Once daily (Morning)', '30 days', 'Do not stop abruptly'),
(3, 'Sumatriptan', '50 mg', 'SOS (As needed)', '15 days', 'Take at onset of migraine aura'),
(4, 'Aceclofenac + Paracetamol', '100mg/325mg', 'Twice daily', '7 days', 'Take strictly after food'),
(4, 'Pantoprazole', '40 mg', 'Once daily', '7 days', 'Before breakfast'),
(5, 'Metformin SR', '500 mg', 'Twice daily', '60 days', 'Take with meals'),
(6, 'Telmisartan', '40 mg', 'Once daily (Morning)', '30 days', 'Monitor BP regularly'),
(7, 'Clopidogrel', '75 mg', 'Once daily', '30 days', 'After lunch'),
(7, 'Rosuvastatin', '20 mg', 'Once daily (Night)', '30 days', 'At bedtime'),
(8, 'Levothyroxine Sodium', '50 mcg', 'Once daily (Morning)', '45 days', 'Empty stomach, 30 min before breakfast');

-- 9. ROOMS (8 Rooms) & BEDS (20 Beds)
INSERT INTO Rooms (room_number, room_type, department_id, floor, daily_rate, description) VALUES
('GW-101', 'General Ward', 6, '1st Floor', 1500.00, 'Male General Medical Ward - 4 beds'),
('GW-102', 'General Ward', 6, '1st Floor', 1500.00, 'Female General Medical Ward - 4 beds'),
('PR-201', 'Private Room', 1, '2nd Floor', 4500.00, 'Deluxe Private Cardiac Suite with attendant couch'),
('PR-202', 'Private Room', 3, '2nd Floor', 4200.00, 'Private Orthopedic Recovery Room'),
('PR-203', 'Private Room', 4, '1st Floor', 4000.00, 'Pediatric Private Family Suite'),
('ICU-301', 'ICU', 1, '3rd Floor', 9500.00, 'Cardiac & Medical Intensive Care Unit'),
('ICU-302', 'ICU', 2, '3rd Floor', 9500.00, 'Neuro Critical Care Unit'),
('ER-001', 'Emergency', 7, 'Ground Floor', 3000.00, 'Acute Trauma & Emergency Observation Bay');

INSERT INTO Beds (room_id, bed_number, status) VALUES
(1, 'B1', 'Available'), (1, 'B2', 'Available'), (1, 'B3', 'Available'), (1, 'B4', 'Available'),
(2, 'B1', 'Available'), (2, 'B2', 'Available'), (2, 'B3', 'Maintenance'), (2, 'B4', 'Available'),
(3, 'B1', 'Available'),
(4, 'B1', 'Available'),
(5, 'B1', 'Available'),
(6, 'B1', 'Available'), (6, 'B2', 'Available'), (6, 'B3', 'Available'),
(7, 'B1', 'Available'), (7, 'B2', 'Available'),
(8, 'B1', 'Available'), (8, 'B2', 'Available'), (8, 'B3', 'Available'), (8, 'B4', 'Available');

-- 10. ADMISSIONS (3 active 'Admitted' trigger beds -> Occupied; 2 historical 'Discharged')
INSERT INTO Admissions (patient_id, bed_id, admitting_doctor_id, admission_date, discharge_date, status, admission_reason, discharge_notes) VALUES
(9, 12, 1, DATE_SUB(NOW(), INTERVAL 15 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY), 'Discharged', 'Elective coronary angioplasty', 'Discharged in stable hemodynamic condition.'),
(4, 10, 4, DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), 'Discharged', 'Severe knee effusion & pain management', 'Swelling subsided; follow-up physiotherapy.'),
(13, 9, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), NULL, 'Admitted', 'Unstable angina monitoring & stress evaluation', NULL),
(15, 15, 3, DATE_SUB(NOW(), INTERVAL 1 DAY), NULL, 'Admitted', 'Acute vertigo and neuro observation', NULL),
(7, 1, 5, NOW(), NULL, 'Admitted', 'Post-orthopedic arthroscopy observation', NULL);

-- 11. BILLS (8 Bills) & BILL ITEMS & PAYMENTS
-- Note: Bills start with paid_amount=0, pending_balance=total_amount, payment_status='Pending'.
-- Trigger trg_payment_update_bill automatically recalculates Bills upon Payments INSERT below!
INSERT INTO Bills (invoice_number, patient_id, admission_id, appointment_id, bill_date, consultation_charges, room_charges, medicine_charges, other_charges, total_amount, paid_amount, pending_balance, payment_status, notes) VALUES
('INV-2026-0001', 1, NULL, 1, DATE_SUB(CURRENT_DATE, INTERVAL 60 DAY), 1200.00, 0.00, 850.00, 600.00, 2650.00, 0.00, 2650.00, 'Pending', 'Cardiology OPD + ECG + Lipid Panel'),
('INV-2026-0002', 2, NULL, 2, DATE_SUB(CURRENT_DATE, INTERVAL 52 DAY), 700.00, 0.00, 480.00, 0.00, 1180.00, 0.00, 1180.00, 'Pending', 'Dermatology consultation & creams'),
('INV-2026-0003', 3, NULL, 3, DATE_SUB(CURRENT_DATE, INTERVAL 45 DAY), 1100.00, 0.00, 620.00, 4500.00, 6220.00, 0.00, 6220.00, 'Pending', 'Neurology consult + Brain MRI'),
('INV-2026-0004', 9, 1, 9, DATE_SUB(CURRENT_DATE, INTERVAL 11 DAY), 2400.00, 38000.00, 4200.00, 12000.00, 56600.00, 0.00, 56600.00, 'Pending', '4-day ICU stay & angioplasty procedure'),
('INV-2026-0005', 4, 2, 4, DATE_SUB(CURRENT_DATE, INTERVAL 6 DAY), 1000.00, 12600.00, 1450.00, 1800.00, 16850.00, 0.00, 16850.00, 'Pending', 'Orthopedic private room stay (3 days)'),
('INV-2026-0006', 6, NULL, 6, DATE_SUB(CURRENT_DATE, INTERVAL 24 DAY), 950.00, 0.00, 540.00, 2200.00, 3690.00, 0.00, 3690.00, 'Pending', 'Holter monitor & cardiology OPD'),
('INV-2026-0007', 13, 3, NULL, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY), 1200.00, 9000.00, 1600.00, 3200.00, 15000.00, 0.00, 15000.00, 'Pending', 'Interim inpatient bill - Cardiac Suite'),
('INV-2026-0008', 12, NULL, 12, CURRENT_DATE, 650.00, 0.00, 320.00, 750.00, 1720.00, 0.00, 1720.00, 'Pending', 'General Medicine + Thyroid Blood Panel');

INSERT INTO Bill_Items (bill_id, category, description, quantity, unit_price, line_total) VALUES
(1, 'Consultation', 'Cardiology Specialist Fee', 1, 1200.00, 1200.00),
(1, 'Medicine', 'Atorvastatin & Ecosprin 30-day pack', 1, 850.00, 850.00),
(1, 'Other', '12-Lead ECG + Fasting Lipid Profile', 1, 600.00, 600.00),
(2, 'Consultation', 'Dermatology Consultation', 1, 700.00, 700.00),
(2, 'Medicine', 'Topical Cream & Antihistamines', 1, 480.00, 480.00),
(3, 'Consultation', 'Neurology Consultation', 1, 1100.00, 1100.00),
(3, 'Medicine', 'Migraine Prophylaxis Pack', 1, 620.00, 620.00),
(3, 'Other', 'MRI Brain Plain Screening', 1, 4500.00, 4500.00),
(4, 'Consultation', 'Interventional Cardiology Visits', 2, 1200.00, 2400.00),
(4, 'Room', 'Cardiac ICU Stay (4 days)', 4, 9500.00, 38000.00),
(4, 'Medicine', 'Inpatient Cardiac Medications', 1, 4200.00, 4200.00),
(4, 'Other', 'Cath Lab & Stent Monitoring Charges', 1, 12000.00, 12000.00),
(5, 'Consultation', 'Orthopedic Surgeon Rounds', 1, 1000.00, 1000.00),
(5, 'Room', 'Private Room PR-202 (3 days)', 3, 4200.00, 12600.00),
(5, 'Medicine', 'Analgesics & Joint Supplements', 1, 1450.00, 1450.00),
(5, 'Other', 'Knee X-Ray & Physiotherapy', 1, 1800.00, 1800.00),
(6, 'Consultation', 'Cardiology Follow-up', 1, 950.00, 950.00),
(6, 'Medicine', 'Antihypertensive Prescription', 1, 540.00, 540.00),
(6, 'Other', '24-Hr Holter ECG Study', 1, 2200.00, 2200.00),
(7, 'Consultation', 'Cardiology Admission Consult', 1, 1200.00, 1200.00),
(7, 'Room', 'Private Cardiac Suite (2 days)', 2, 4500.00, 9000.00),
(7, 'Medicine', 'IV & Oral Cardiac Medications', 1, 1600.00, 1600.00),
(7, 'Other', 'Troponin-I & Echo Screening', 1, 3200.00, 3200.00),
(8, 'Consultation', 'Internal Medicine Consultation', 1, 650.00, 650.00),
(8, 'Medicine', 'Levothyroxine 45-day Supply', 1, 320.00, 320.00),
(8, 'Other', 'Thyroid Function Test (T3, T4, TSH)', 1, 750.00, 750.00);

-- Payments (Trigger trg_payment_update_bill updates Bills status -> Paid / Partially Paid)
INSERT INTO Payments (bill_id, payment_date, amount, payment_method, transaction_reference, received_by, notes) VALUES
(1, DATE_SUB(NOW(), INTERVAL 60 DAY), 2650.00, 'UPI', 'UPI-99881234', 2, 'Settled at front desk'),
(2, DATE_SUB(NOW(), INTERVAL 52 DAY), 1180.00, 'Card', 'CARD-445511', 2, 'Visa Debit payment'),
(3, DATE_SUB(NOW(), INTERVAL 45 DAY), 6220.00, 'Card', 'CARD-778899', 3, 'Full settlement'),
(4, DATE_SUB(NOW(), INTERVAL 11 DAY), 40000.00, 'Insurance', 'INS-STAR-8821', 3, 'Insurance cashless partial approval'),
(4, DATE_SUB(NOW(), INTERVAL 10 DAY), 16600.00, 'Bank Transfer', 'NEFT-2026-441', 3, 'Balance paid by patient family'),
(5, DATE_SUB(NOW(), INTERVAL 6 DAY), 10000.00, 'UPI', 'UPI-55667788', 2, 'Advance discharge payment'),
(7, DATE_SUB(NOW(), INTERVAL 1 DAY), 5000.00, 'Cash', 'CASH-REC-104', 2, 'Admission deposit');
