import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Search, Stethoscope, Trash2 } from 'lucide-react';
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
  department_id: '',
  specialization: '',
  phone: '',
  email: '',
  experience_years: '5',
  consultation_fee: '800',
  availability_status: 'Available'
};

export default function DoctorsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [availability, setAvailability] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [docRes, deptRes] = await Promise.all([
        api.get('/doctors', {
          params: { search, department_id: departmentId, availability_status: availability }
        }),
        api.get('/departments')
      ]);
      setDoctors(docRes.data.data);
      setDepartments(deptRes.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, availability, showToast]);

  useEffect(() => {
    const t = setTimeout(fetchData, 200);
    return () => clearTimeout(t);
  }, [fetchData]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      department_id: departments[0]?.department_id || ''
    });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setForm({
      full_name: doc.full_name,
      department_id: doc.department_id,
      specialization: doc.specialization,
      phone: doc.phone,
      email: doc.email,
      experience_years: String(doc.experience_years),
      consultation_fee: String(doc.consultation_fee),
      availability_status: doc.availability_status
    });
    setModalOpen(true);
  };

  const openProfile = async (doctorId) => {
    try {
      const res = await api.get(`/doctors/${doctorId}`);
      setProfile(res.data);
      setProfileOpen(true);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/doctors/${editing.doctor_id}`, form);
        showToast('Doctor profile updated.');
      } else {
        await api.post('/doctors', form);
        showToast('New doctor added.');
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/doctors/${deleteTarget.doctor_id}`);
      showToast('Doctor removed.');
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Doctor Directory</h2>
          <p className="text-sm text-slate-500">
            Manage medical specialists, consultation fees, and availability ({doctors.length} doctors)
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add Doctor
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctor, specialization, code..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-medical-500"
          />
        </div>
        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.department_id} value={d.department_id}>
              {d.department_name}
            </option>
          ))}
        </select>
        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Busy">Busy</option>
          <option value="On Leave">On Leave</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : doctors.length === 0 ? (
        <EmptyState icon={Stethoscope} title="No doctors found" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Code</th>
                  <th className="px-5 py-3.5 font-semibold">Doctor</th>
                  <th className="px-5 py-3.5 font-semibold">Department</th>
                  <th className="px-5 py-3.5 font-semibold">Experience</th>
                  <th className="px-5 py-3.5 font-semibold">Fee</th>
                  <th className="px-5 py-3.5 font-semibold">Availability</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((d) => (
                  <tr key={d.doctor_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-medical-700">{d.doctor_code}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{d.full_name}</div>
                      <div className="text-xs text-slate-500">{d.specialization}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{d.department_name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{d.experience_years} yrs</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{formatCurrency(d.consultation_fee)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={d.availability_status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openProfile(d.doctor_id)}
                          title="View Profile"
                          className="p-2 rounded-lg text-medical-600 hover:bg-medical-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(d)}
                              title="Edit Doctor"
                              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(d)}
                              title="Delete Doctor"
                              className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.full_name}` : 'Add New Doctor'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Full Name *</label>
            <input
              required
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Dr. ..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department *</label>
            <select
              required
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Specialization *</label>
            <input
              required
              type="text"
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Experience (Years) *</label>
            <input
              required
              type="number"
              min="0"
              value={form.experience_years}
              onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Fee (₹) *</label>
            <input
              required
              type="number"
              min="0"
              step="50"
              value={form.consultation_fee}
              onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Status *</label>
            <select
              value={form.availability_status}
              onChange={(e) => setForm({ ...form, availability_status: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl disabled:opacity-50"
            >
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Add Doctor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Doctor Profile Modal */}
      <Modal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Doctor Profile & Schedule"
        size="lg"
      >
        {profile && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-medical-50/70 border border-medical-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Doctor</p>
                <p className="font-bold text-slate-900">{profile.doctor.full_name}</p>
                <p className="text-xs text-medical-700 font-semibold">{profile.doctor.doctor_code}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Department & Specialty</p>
                <p className="font-semibold text-slate-800">{profile.doctor.department_name}</p>
                <p className="text-xs text-slate-500">{profile.doctor.specialization}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Fee & Status</p>
                <p className="font-bold text-slate-900">{formatCurrency(profile.doctor.consultation_fee)}</p>
                <StatusBadge status={profile.doctor.availability_status} />
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Appointment History ({profile.appointments.length})
              </h4>
              {profile.appointments.length === 0 ? (
                <p className="text-xs text-slate-400">No appointments scheduled yet.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {profile.appointments.map((a) => (
                    <div key={a.appointment_id} className="p-3 rounded-xl bg-slate-50 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {a.patient_name} ({a.patient_code})
                        </p>
                        <p className="text-slate-500">
                          {formatDate(a.appointment_date)} at {String(a.appointment_time).slice(0, 5)} · {a.reason}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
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
        title="Delete Doctor"
        message={`Are you sure you want to delete ${deleteTarget?.full_name}? Doctors with existing appointments or medical records cannot be deleted.`}
        confirmLabel="Delete Doctor"
      />
    </div>
  );
}
