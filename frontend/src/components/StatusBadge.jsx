import React from 'react';

const VARIANT_MAP = {
  // Appointments
  Scheduled: 'bg-medical-50 text-medical-700 border-medical-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',

  // Doctors
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Busy: 'bg-amber-50 text-amber-700 border-amber-200',
  'On Leave': 'bg-slate-100 text-slate-600 border-slate-200',

  // Beds
  Occupied: 'bg-rose-50 text-rose-700 border-rose-200',
  Maintenance: 'bg-amber-50 text-amber-700 border-amber-200',

  // Admissions
  Admitted: 'bg-medical-50 text-medical-700 border-medical-200',
  Discharged: 'bg-slate-100 text-slate-700 border-slate-200',

  // Billing
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Partially Paid': 'bg-amber-50 text-amber-700 border-amber-200',
  Pending: 'bg-rose-50 text-rose-700 border-rose-200',

  // Staff / Users
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Administrator: 'bg-medical-50 text-medical-700 border-medical-200',
  Staff: 'bg-tealcare-50 text-tealcare-700 border-tealcare-100'
};

export default function StatusBadge({ status }) {
  const cls = VARIANT_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {status}
    </span>
  );
}
