import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Printer } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

const PIE_COLORS = ['#0284C7', '#0D9488', '#0EA5E9', '#6366F1', '#F59E0B'];

export default function ReportsPage() {
  const { showToast } = useToast();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/overview')
      .then((res) => setReport(res.data))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Generating hospital analytics & reports..." />;
  if (!report) return null;

  const {
    patientSummary,
    monthlyRegistrations,
    monthlyAppointments,
    doctorWiseAppointments,
    departmentPatients,
    monthlyRevenue,
    paymentMethodBreakdown,
    pendingPayments,
    bedOccupancyByType
  } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Reports & Analytics</h2>
          <p className="text-sm text-slate-500">
            SQL aggregate reports, stored procedures, and multi-table JOIN analytics
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl"
        >
          <Printer className="w-4 h-4" /> Print Report
        </button>
      </div>

      {/* Patient Demographics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs text-slate-500">Total Registered</p>
          <p className="text-2xl font-bold text-medical-700 mt-1">{patientSummary.totalPatients}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs text-slate-500">Male Patients</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{patientSummary.maleCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs text-slate-500">Female Patients</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{patientSummary.femaleCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs text-slate-500">Other</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{patientSummary.otherCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs text-slate-500">Average Patient Age</p>
          <p className="text-2xl font-bold text-tealcare-700 mt-1">{patientSummary.avgAge || 0} yrs</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">1. Monthly Patient Registrations</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRegistrations}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="total" name="Registrations" stroke="#0284C7" fill="#BAE3FD" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">2. Monthly Appointments</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyAppointments}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="completed" name="Completed" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="scheduled" name="Scheduled" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelled" name="Cancelled" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">3. Revenue Billed vs Collected</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="totalBilled" name="Billed (₹)" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalCollected" name="Collected (₹)" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">4. Collections by Payment Method</h3>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentMethodBreakdown}
                  dataKey="total_amount"
                  nameKey="payment_method"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label={({ payment_method, percent }) => `${payment_method} (${(percent * 100).toFixed(0)}%)`}
                >
                  {paymentMethodBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Doctor-Wise & Department-Wise Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">5. Doctor-wise Appointments</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Doctor</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Completed</th>
                  <th className="px-4 py-3 text-right">Scheduled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctorWiseAppointments.map((d) => (
                  <tr key={d.doctor_code}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{d.doctor_name}</td>
                    <td className="px-4 py-3 text-slate-600">{d.department_name}</td>
                    <td className="px-4 py-3 text-right font-bold">{d.total_appointments}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{d.completed_appointments}</td>
                    <td className="px-4 py-3 text-right text-medical-700 font-semibold">{d.scheduled_appointments}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              6. Department-wise Patients (Stored Procedure: sp_get_department_stats)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Doctors</th>
                  <th className="px-4 py-3 text-right">Staff</th>
                  <th className="px-4 py-3 text-right">Appointments</th>
                  <th className="px-4 py-3 text-right">Unique Patients</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departmentPatients.map((dept) => (
                  <tr key={dept.department_id}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{dept.department_name}</td>
                    <td className="px-4 py-3 text-right">{dept.total_doctors}</td>
                    <td className="px-4 py-3 text-right">{dept.total_staff}</td>
                    <td className="px-4 py-3 text-right font-semibold text-medical-700">{dept.total_appointments}</td>
                    <td className="px-4 py-3 text-right font-bold text-tealcare-700">{dept.unique_patients}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bed Occupancy + Pending Payments */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">7. Bed Occupancy by Room Type</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Room Type</th>
                  <th className="px-4 py-3 text-right">Total Beds</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Occupied</th>
                  <th className="px-4 py-3 text-right">Maintenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bedOccupancyByType.map((row) => (
                  <tr key={row.room_type}>
                    <td className="px-4 py-3 font-semibold text-slate-900">{row.room_type}</td>
                    <td className="px-4 py-3 text-right font-bold">{row.total_beds}</td>
                    <td className="px-4 py-3 text-right text-emerald-700 font-semibold">{row.available_beds}</td>
                    <td className="px-4 py-3 text-right text-rose-700 font-semibold">{row.occupied_beds}</td>
                    <td className="px-4 py-3 text-right text-amber-700 font-semibold">{row.maintenance_beds}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">8. Outstanding Pending Payments</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Bill Date</th>
                  <th className="px-4 py-3 text-right">Pending Balance</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingPayments.map((b) => (
                  <tr key={b.bill_id}>
                    <td className="px-4 py-3 font-bold text-medical-700">{b.invoice_number}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{b.patient_name}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(b.bill_date)}</td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">{formatCurrency(b.pending_balance)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.payment_status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
