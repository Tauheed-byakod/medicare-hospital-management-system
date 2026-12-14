import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  CalendarCheck2,
  CalendarPlus,
  CreditCard,
  DollarSign,
  Receipt,
  Stethoscope,
  UserPlus,
  Users
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api, { formatCurrency, formatDate, getErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then((res) => setData(res.data))
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading MediCare dashboard metrics..." />;
  if (!data) return null;

  const { cards, charts, recentAppointments, recentPatients } = data;

  const statCards = [
    {
      label: 'Total Patients',
      value: cards.totalPatients,
      sub: 'Registered in MySQL',
      icon: Users,
      color: 'bg-medical-50 text-medical-600'
    },
    {
      label: 'Total Doctors',
      value: cards.totalDoctors,
      sub: 'Active specialists',
      icon: Stethoscope,
      color: 'bg-tealcare-50 text-tealcare-600'
    },
    {
      label: "Today's Appointments",
      value: cards.todayAppointments,
      sub: 'Scheduled / active today',
      icon: CalendarCheck2,
      color: 'bg-sky-50 text-sky-600'
    },
    {
      label: 'Available Beds',
      value: `${cards.availableBeds} / ${cards.totalBeds}`,
      sub: 'Across all hospital wards',
      icon: BedDouble,
      color: 'bg-emerald-50 text-emerald-600'
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(cards.totalRevenue),
      sub: 'Collected payments',
      icon: DollarSign,
      color: 'bg-indigo-50 text-indigo-600'
    },
    {
      label: 'Pending Payments',
      value: formatCurrency(cards.pendingPayments),
      sub: 'Outstanding balances',
      icon: Receipt,
      color: 'bg-amber-50 text-amber-600'
    }
  ];

  const quickActions = [
    { label: 'Register Patient', icon: UserPlus, to: '/patients', color: 'bg-medical-600 hover:bg-medical-700 text-white' },
    { label: 'Schedule Appointment', icon: CalendarPlus, to: '/appointments', color: 'bg-tealcare-600 hover:bg-tealcare-700 text-white' },
    { label: 'Allocate Bed', icon: BedDouble, to: '/rooms-beds', color: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200' },
    { label: 'Generate Bill', icon: CreditCard, to: '/billing', color: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200' }
  ];

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Hospital Overview</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time operational analytics powered by MediCare MySQL database
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {quickActions.map(({ label, icon: Icon, to, color }) => (
            <button
              key={label}
              type="button"
              onClick={() => navigate(to)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xs transition-all ${color}`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card hover:shadow-soft transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-500">{label}</span>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-slate-900 truncate">{value}</p>
            <p className="text-[11px] text-slate-400 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Patient Registration Analytics */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">Patient Registration Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Monthly new patient registrations</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyRegistrations}>
                <defs>
                  <linearGradient id="patientGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Patients"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  fill="url(#patientGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Appointment Statistics */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">Appointment Statistics</h3>
          <p className="text-xs text-slate-500 mb-4">Completed vs Scheduled vs Cancelled</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyAppointments}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="completed" name="Completed" fill="#0D9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="scheduled" name="Scheduled" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cancelled" name="Cancelled" fill="#F43F5E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department-wise Patient Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card">
          <h3 className="text-sm font-semibold text-slate-900">Department Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Patients & appointments per department</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.departmentDistribution} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={105}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="patients" name="Unique Patients" fill="#0284C7" radius={[0, 4, 4, 0]} />
                <Bar dataKey="appointments" name="Appointments" fill="#14B8A6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Recent Appointments */}
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Appointments</h3>
              <p className="text-xs text-slate-500">Latest scheduled & completed visits</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/appointments')}
              className="text-xs font-semibold text-medical-600 hover:text-medical-700"
            >
              View All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Patient</th>
                  <th className="px-5 py-3 font-semibold">Doctor</th>
                  <th className="px-5 py-3 font-semibold">Date & Time</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAppointments.map((a) => (
                  <tr key={a.appointment_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-medical-700">{a.appointment_code}</td>
                    <td className="px-5 py-3 font-medium text-slate-800">{a.patient_name}</td>
                    <td className="px-5 py-3 text-slate-600">
                      <div>{a.doctor_name}</div>
                      <div className="text-[11px] text-slate-400">{a.department_name}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {formatDate(a.appointment_date)} · {String(a.appointment_time).slice(0, 5)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Patient Registrations */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Registrations</h3>
              <p className="text-xs text-slate-500">Newly enrolled patients</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/patients')}
              className="text-xs font-semibold text-medical-600 hover:text-medical-700"
            >
              Manage →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentPatients.map((p) => (
              <div key={p.patient_id} className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-50/70">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-medical-50 text-medical-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {p.full_name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{p.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {p.patient_code} · {p.gender}, {p.age}y · {p.blood_group}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0 ml-2">
                  {formatDate(p.registration_date)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
