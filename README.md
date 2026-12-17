# MediCare — Hospital Management System (DBMS Mini-Project)

**MediCare** is a full-stack, database-driven Hospital Management System built with **React, Vite, Tailwind CSS, Node.js, Express.js, and MySQL/MariaDB**. Designed as an engineering college DBMS mini-project, it models real-world hospital workflows using a normalized 15-table relational schema, views, stored procedures, triggers, and ACID transactions.

---

## 1. Project Objectives

- Centralize hospital operations across patients, doctors, departments, appointments, electronic medical records (EMR), prescriptions, inpatient rooms/beds, billing, payments, and staff.
- Enforce relational integrity using primary keys, foreign keys, `UNIQUE`, `NOT NULL`, and `CHECK` constraints.
- Automate critical consistency rules directly in MySQL/MariaDB using triggers, views, stored procedures, and row-locked transactions.
- Provide a clean, responsive healthcare SaaS dashboard with real-time analytics and role-based access control (RBAC).

---

## 2. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router, Lucide React, Recharts, Axios |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcrypt`, `dotenv`, `helmet`, `cors` |
| **Database** | MySQL 8.0+ / MariaDB 10.6+ (`mysql2` promise pool with parameterized queries) |

---

## 3. Core Functional Modules

1. **Authentication & RBAC (`/login`, `/settings`)**: Secure login with `bcrypt` password hashing, JWT session verification, and two roles (`Administrator` and `Staff`).
2. **Executive Dashboard (`/`)**: 6 real-time KPI cards (Total Patients, Total Doctors, Today's Appointments, Available Beds, Total Revenue, Pending Payments), Recharts trend/distribution charts, live notifications, global search, and quick actions.
3. **Patient Management (`/patients`)**: Registration via stored procedure `sp_register_patient`, search, gender/blood-group filtering, sorting, pagination, edit, safeguard delete, and a 360° Patient Profile modal.
4. **Doctor Directory (`/doctors`)**: Add/edit/delete doctors (Admin), search, department & availability filters, consultation fees, and doctor schedule modal.
5. **Department Management (`/departments`)**: Manage hospital units with doctor/staff/room counts and dependency safeguards on delete.
6. **Appointment Management (`/appointments`)**: Schedule, edit, complete, or cancel visits with automated conflict prevention for the same doctor/date/time.
7. **Medical Records (`/medical-records`)**: Record consultation symptoms, vitals, diagnosis, treatment plans, and follow-up dates.
8. **Prescription Management (`/prescriptions`)**: Transactional creation of prescriptions and itemized medicines (`Prescriptions` + `Prescription_Items`) with printable layout.
9. **Rooms & Beds (`/rooms-beds`)**: Manage rooms (`General Ward`, `Private Room`, `ICU`, `Emergency`), allocate beds to admitted patients, and discharge patients with automatic bed status updates.
10. **Billing & Payments (`/billing`)**: Generate itemized invoices (`Bills` + `Bill_Items`), record partial/full payments (`Payments`), auto-calculate pending balances via triggers, and print invoices.
11. **Staff Management (`/staff`)**: Manage nurses, technicians, and administrative personnel across departments.
12. **Reports & Analytics (`/reports`)**: Monthly registrations, monthly appointments, doctor-wise load, department-wise statistics (`sp_get_department_stats`), revenue/payment methods, bed occupancy, and pending balances.

---

## 4. Database Design & ER Diagram

The database `medicare_hms` uses **15 normalized InnoDB tables** (3NF), **3 Views**, **2 Stored Procedures**, and **5 Triggers**.

### ER Diagram (Mermaid)

```mermaid
erDiagram
    Departments ||--o{ Doctors : "employs"
    Departments ||--o{ Staff : "assigns"
    Departments ||--o{ Rooms : "owns"

    Patients ||--o{ Appointments : "books"
    Doctors ||--o{ Appointments : "attends"

    Patients ||--o{ Medical_Records : "has"
    Doctors ||--o{ Medical_Records : "authors"
    Appointments ||--o| Medical_Records : "generates"

    Patients ||--o{ Prescriptions : "receives"
    Doctors ||--o{ Prescriptions : "prescribes"
    Medical_Records ||--o| Prescriptions : "links"
    Prescriptions ||--|{ Prescription_Items : "contains"

    Rooms ||--|{ Beds : "contains"
    Patients ||--o{ Admissions : "admitted_in"
    Beds ||--o{ Admissions : "allocated_to"
    Doctors ||--o{ Admissions : "admits"

    Patients ||--o{ Bills : "billed_for"
    Admissions ||--o| Bills : "incurs"
    Appointments ||--o| Bills : "incurs"
    Bills ||--|{ Bill_Items : "itemized_by"
    Bills ||--o{ Payments : "settled_by"
    Users ||--o{ Payments : "records"
```

### Table Relationships Summary

- `Doctors.department_id` -> `Departments.department_id` (`ON DELETE RESTRICT`)
- `Staff.department_id` -> `Departments.department_id` (`ON DELETE RESTRICT`)
- `Appointments.patient_id` -> `Patients.patient_id`, `Appointments.doctor_id` -> `Doctors.doctor_id`
- `Medical_Records` links `Patients`, `Doctors`, and optional `Appointments`
- `Prescriptions` links `Patients`, `Doctors`, and optional `Medical_Records`; `Prescription_Items.prescription_id` cascades on delete (`ON DELETE CASCADE`)
- `Beds.room_id` -> `Rooms.room_id` (`ON DELETE CASCADE`) with unique `(room_id, bed_number)`
- `Admissions` links `Patients`, `Beds`, and `Doctors`
- `Bills` links `Patients` (plus optional `Admissions` / `Appointments`); `Bill_Items.bill_id` cascades on delete; `Payments.bill_id` -> `Bills.bill_id` (`ON DELETE RESTRICT`) and `Payments.received_by` -> `Users.user_id`

---

## 5. DBMS Concepts Demonstrated

All concepts are actively implemented in [`database/schema.sql`](database/schema.sql), [`database/dbms_queries.sql`](database/dbms_queries.sql), and backend controllers:

1. **DDL (`CREATE`, `ALTER`, `DROP`)**: Table creation with constraints & demo audit table lifecycle in `dbms_queries.sql`.
2. **DML (`INSERT`, `UPDATE`, `DELETE`)**: Operational CRUD across all modules and `dbms_queries.sql`.
3. **DQL (`SELECT`)**: Filtered, sorted, and paginated queries.
4. **Joins (`INNER JOIN`, `LEFT JOIN`)**: Multi-table joins for appointments, bed occupancy, EMR, and department summaries.
5. **Aggregate Functions (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`)**: Dashboard KPI cards, revenue reports, and age statistics.
6. **`GROUP BY` & `HAVING`**: Department appointment load and doctor revenue analytics.
7. **Subqueries (Scalar, `IN`, `EXISTS`)**: Above-average doctor fees, pending bill patients, and admitted patient checks.
8. **Views**:
   - `v_patient_appointment_history`
   - `v_bed_occupancy_summary`
   - `v_billing_summary`
9. **Stored Procedures**:
   - `sp_register_patient` (generates `PAT-xxxx` code, computes age from DOB, inserts patient)
   - `sp_get_department_stats` (aggregates doctors, staff, appointments, and unique patients per department)
10. **Triggers**:
    - `trg_prevent_double_booking` & `trg_prevent_double_booking_update` (prevents conflicting active doctor slots via `SIGNAL SQLSTATE '45000'`)
    - `trg_admission_bed_occupied` (marks `Beds.status = 'Occupied'` when a patient is admitted)
    - `trg_discharge_bed_available` (marks `Beds.status = 'Available'` when a patient is discharged)
    - `trg_payment_update_bill` (recalculates `paid_amount`, `pending_balance`, and `payment_status` after every payment)
11. **Transactions**: Atomic multi-table operations (`START TRANSACTION ... COMMIT / ROLLBACK` and `SELECT ... FOR UPDATE`) for prescriptions, bed admissions/discharges, bill creation, and payment recording.
12. **Normalization & Constraints**: 3NF schema with 22 foreign keys, `UNIQUE` keys, `NOT NULL`, `ENUM`, `DEFAULT`, `CHECK` constraints, and B-tree indexes.

---

## 6. Project Structure

```text
Hospital-Management-System/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/initDb.js
│   ├── utils/helpers.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── database/
│   ├── schema.sql
│   ├── seed.sql
│   └── dbms_queries.sql
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## 7. Windows Setup Guide (VS Code & PowerShell)

### Prerequisites
- **Node.js** (v18+ or v22+)
- **MySQL 8.0+** or **MariaDB 10.6+ / 13.x** running on `127.0.0.1:3306`

### Step 1: Create Database & Application User in MySQL / MariaDB
Open your MySQL/MariaDB client (or HeidiSQL / MySQL Workbench) and run:

```sql
CREATE DATABASE IF NOT EXISTS medicare_hms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'medicare_app'@'localhost' IDENTIFIED BY 'YOUR_DATABASE_PASSWORD';
CREATE USER IF NOT EXISTS 'medicare_app'@'127.0.0.1' IDENTIFIED BY 'YOUR_DATABASE_PASSWORD';
GRANT ALL PRIVILEGES ON medicare_hms.* TO 'medicare_app'@'localhost';
GRANT ALL PRIVILEGES ON medicare_hms.* TO 'medicare_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

*(Note: On MariaDB 13.x, if your default authentication plugin is GSSAPI, use `IDENTIFIED VIA mysql_native_password USING PASSWORD('YOUR_DATABASE_PASSWORD')`.)*

### Step 2: Configure Environment Variables
Copy `backend\.env.example` to `backend\.env` in PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
```

Update `backend\.env` with your MySQL credentials:

```env
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=medicare_app
DB_PASSWORD=YOUR_DATABASE_PASSWORD
DB_NAME=medicare_hms
JWT_SECRET=your_random_secret_key
JWT_EXPIRES_IN=12h
CLIENT_URL=http://localhost:5173
```

### Step 3: Install Dependencies & Initialize Database

```powershell
# 1. Install backend packages and initialize schema + seed data
cd backend
npm install
npm run db:init

# 2. Install frontend packages
cd ..\frontend
npm install
```

*(Or run `database/schema.sql` followed by `database/seed.sql` directly inside MySQL Workbench / HeidiSQL.)*

### Step 4: Run Backend & Frontend (Two VS Code PowerShell Terminals)

**Terminal 1 — Backend API (`http://localhost:5000`):**
```powershell
cd backend
npm run dev
```

**Terminal 2 — Frontend Vite App (`http://localhost:5173`):**
```powershell
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## 8. Demo Login Credentials

Seeded via `database/seed.sql` (passwords hashed with `bcrypt`):

| Role | Username | Email | Password | Permissions |
| --- | --- | --- | --- | --- |
| **Administrator** | `admin` | `admin@medicare.org` | `YOUR_DATABASE_PASSWORD` | Full access (manage doctors, departments, staff, rooms, users, delete records) |
| **Staff** | `reception` | `reception@medicare.org` | `YOUR_DATABASE_PASSWORD` | Manage patients, appointments, EMR, prescriptions, admissions, billing & payments |
| **Staff** | `billing_staff` | `billing@medicare.org` | `YOUR_DATABASE_PASSWORD` | Billing, payments, and daily front-desk clinical workflows |

---

## 9. Free Cloud Deployment & Updating Without Data Loss

MediCare is pre-configured for free 3-tier cloud deployment:
- **Database:** Free Cloud MySQL/MariaDB (e.g. **Clever Cloud** MySQL add-on or **filess.io** — choose a provider that supports MySQL triggers & stored procedures)
- **Backend API:** **Render** Free Web Service (`render.yaml` + `backend/`)
- **Frontend SPA:** **Vercel** Hobby Tier (`frontend/vercel.json` + `frontend/`)

### Environment Variables Summary

**Backend (Render):**
- `NODE_ENV=production`
- `PORT=10000`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (from your cloud MySQL provider)
- `DB_SSL=true`
- `JWT_SECRET` (long random string)
- `CLIENT_URL` (your Vercel URL, e.g., `https://medicare-hms.vercel.app`)

**Frontend (Vercel — Root Directory: `frontend`):**
- `VITE_API_URL` (your Render API URL + `/api`, e.g., `https://medicare-hms-api.onrender.com/api`)

### Updating After Deployment Without Losing Data
1. Make code changes locally and push to `main`:
   ```powershell
   git add .
   git commit -m "Describe your update"
   git push origin main
   ```
2. **Vercel** and **Render** automatically rebuild and redeploy your app from GitHub.
3. Because `backend/scripts/initDb.js` checks for existing tables and skips reset unless `--force` is passed—and the production server (`npm start`) never drops or seeds tables—your live MySQL patient, appointment, and billing data remains intact across all deployments.


