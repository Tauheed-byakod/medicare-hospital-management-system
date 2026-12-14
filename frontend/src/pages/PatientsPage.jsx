import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users
} from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const INITIAL_FORM = {
  full_name: '',
  gender: 'Male',
  date_of_birth: '',
  blood_group: 'O+',
  phone: '',
  email: '',
  address: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  registration_date: new Date().toISOString().slice(0, 10)
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function PatientsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [patients, setPatients] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [sortBy, setSortBy] = useState('patient_id');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/patients', {
        params: { search, gender, blood_group: bloodGroup, sortBy, sortOrder, page, limit: 8 }
      });
      setPatients(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, gender, bloodGroup, sortBy, sortOrder, page, showToast]);

  useEffect(() => {
    const t = setTimeout(fetchPatients, 200);
    return () => clearTimeout(t);
  }, [fetchPatients]);

  const openAddModal = () => {
    setEditingPatient(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingPatient(patient);
    setForm({
      full_name: patient.full_name,
      gender: patient.gender,
      date_of_birth: String(patient.date_of_birth).slice(0, 10),
      blood_group: patient.blood_group,
      phone: patient.phone,
      email: patient.email || '',
      address: patient.address,
      emergency_contact_name: patient.emergency_contact_name,
      emergency_contact_phone: patient.emergency_contact_phone,
      registration_date: String(patient.registration_date).slice(0, 10)
    });
    setModalOpen(true);
  };

  const openProfile = async (patientId) => {
    setProfileOpen(true);
    setProfileLoading(true);
    try {
      const res = await api.get(`/patients/${patientId}`);
      setProfileData(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      setProfileOpen(false);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingPatient) {
        await api.put(`/patients/${editingPatient.patient_id}`, form);
        showToast('Patient details updated successfully.');
      } else {
        await api.post('/patients', form);
        showToast('New patient registered successfully.');
      }
      setModalOpen(false);
      fetchPatients();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/patients/${deleteTarget.patient_id}`);
      showToast('Patient record deleted.');
      setDeleteTarget(null);
      fetchPatients();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Patient Management</h2>
          <p className="text-sm text-slate-500">
            Register, search, and inspect comprehensive patient profiles ({pagination.total} total)
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          Register Patient
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, PAT code, phone, email..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-medical-500"
          />
        </div>

        <select
          value={gender}
          onChange={(e) => {
            setGender(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-medical-500"
        >
          <option value="">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={bloodGroup}
          onChange={(e) => {
            setBloodGroup(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-medical-500"
        >
          <option value="">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>

        <select
          value={`${sortBy}:${sortOrder}`}
          onChange={(e) => {
            const [col, ord] = e.target.value.split(':');
            setSortBy(col);
            setSortOrder(ord);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-medical-500"
        >
          <option value="patient_id:DESC">Newest First</option>
          <option value="full_name:ASC">Name (A-Z)</option>
          <option value="age:DESC">Age (High-Low)</option>
          <option value="registration_date:DESC">Registration Date</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner />
      ) : patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients match your search"
          description="Register a new patient or clear active filters to view all patients."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-medical-600 text-white text-sm font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> Register Patient
            </button>
          }
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Patient ID</th>
                  <th className="px-5 py-3.5 font-semibold">Full Name</th>
                  <th className="px-5 py-3.5 font-semibold">Gender / Age</th>
                  <th className="px-5 py-3.5 font-semibold">Blood</th>
                  <th className="px-5 py-3.5 font-semibold">Contact</th>
                  <th className="px-5 py-3.5 font-semibold">Registered</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {patients.map((p) => (
                  <tr key={p.patient_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-medical-700">{p.patient_code}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{p.full_name}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[200px]">{p.address}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {p.gender} · {p.age} yrs
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        {p.blood_group}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{p.phone}</div>
                      <div className="text-xs text-slate-400">{p.email || '—'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDate(p.registration_date)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openProfile(p.patient_id)}
                          title="View Profile"
                          className="p-2 rounded-lg text-medical-600 hover:bg-medical-50 transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          title="Edit Patient"
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete Patient"
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.total} records)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPatient ? `Edit Patient — ${editingPatient.patient_code}` : 'Register New Patient'}
        subtitle="All fields are stored directly in the MediCare MySQL database"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-medical-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth *</label>
            <input
              required
              type="date"
              value={form.date_of_birth}
              onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group *</label>
            <select
              value={form.blood_group}
              onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
            <input
              required
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Date *</label>
            <input
              required
              type="date"
              disabled={Boolean(editingPatient)}
              value={form.registration_date}
              onChange={(e) => setForm({ ...form, registration_date: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl disabled:bg-slate-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Address *</label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Name *</label>
            <input
              required
              type="text"
              value={form.emergency_contact_name}
              onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact Phone *</label>
            <input
              required
              type="text"
              value={form.emergency_contact_phone}
              onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editingPatient ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Patient Profile Modal */}
      <Modal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Patient 360° Profile"
        subtitle="Complete clinical, admission & billing overview"
        size="xl"
      >
        {profileLoading || !profileData ? (
          <LoadingSpinner label="Loading patient history..." />
        ) : (
          <div className="space-y-6">
            <div className="bg-medical-50/70 border border-medical-100 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Patient</p>
                <p className="font-bold text-slate-900">{profileData.patient.full_name}</p>
                <p className="text-xs text-medical-700 font-semibold">{profileData.patient.patient_code}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Demographics</p>
                <p className="font-medium text-slate-800">
                  {profileData.patient.gender}, {profileData.patient.age} yrs
                </p>
                <p className="text-xs text-rose-600 font-semibold">Blood: {profileData.patient.blood_group}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Contact</p>
                <p className="font-medium text-slate-800">{profileData.patient.phone}</p>
                <p className="text-xs text-slate-500 truncate">{profileData.patient.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Emergency Contact</p>
                <p className="font-medium text-slate-800">{profileData.patient.emergency_contact_name}</p>
                <p className="text-xs text-slate-500">{profileData.patient.emergency_contact_phone}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-2xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Appointments ({profileData.appointments.length})
                </h4>
                {profileData.appointments.length === 0 ? (
                  <p className="text-xs text-slate-400">No appointments recorded.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {profileData.appointments.map((a) => (
                      <div key={a.appointment_id} className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">{a.doctor_name}</p>
                          <p className="text-slate-500">
                            {formatDate(a.appointment_date)} · {a.reason}
                          </p>
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 rounded-2xl p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Medical Records ({profileData.medicalRecords.length})
                </h4>
                {profileData.medicalRecords.length === 0 ? (
                  <p className="text-xs text-slate-400">No medical records recorded.</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {profileData.medicalRecords.map((r) => (
                      <div key={r.record_id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                        <div className="flex justify-between font-semibold text-slate-800">
                          <span>{r.diagnosis}</span>
                          <span className="text-slate-400">{formatDate(r.consultation_date)}</span>
                        </div>
                        <p className="text-slate-500 mt-1">{r.treatment}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="border border-slate-200 rounded-2xl p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Billing History ({profileData.bills.length})
              </h4>
              {profileData.bills.length === 0 ? (
                <p className="text-xs text-slate-400">No invoices generated.</p>
              ) : (
                <div className="space-y-2">
                  {profileData.bills.map((b) => (
                    <div key={b.bill_id} className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-medical-700">{b.invoice_number}</span>
                        <span className="text-slate-500 ml-2">{formatDate(b.bill_date)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-800">
                          Total: {formatCurrency(b.total_amount)} (Pending: {formatCurrency(b.pending_balance)})
                        </span>
                        <StatusBadge status={b.payment_status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Patient Record"
        message={`Are you sure you want to delete ${deleteTarget?.full_name} (${deleteTarget?.patient_code})? Patients with linked appointments, admissions, or bills cannot be deleted.`}
        confirmLabel="Delete Patient"
      />
    </div>
  );
}
