import React, { useCallback, useEffect, useState } from 'react';
import { Edit2, Eye, FileHeart, Plus, Search, Trash2 } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const INITIAL_FORM = {
  patient_id: '',
  doctor_id: '',
  consultation_date: new Date().toISOString().slice(0, 10),
  symptoms: '',
  diagnosis: '',
  treatment: '',
  vital_signs: '',
  follow_up_date: ''
};

export default function MedicalRecordsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [records, setRecords] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [patientFilter, setPatientFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [viewRecord, setViewRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLookups = useCallback(async () => {
    try {
      const [patRes, docRes] = await Promise.all([
        api.get('/patients', { params: { limit: 100 } }),
        api.get('/doctors')
      ]);
      setPatients(patRes.data.data);
      setDoctors(docRes.data.data);
    } catch {
      // handled on main fetch
    }
  }, []);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/medical-records', {
        params: { search, patient_id: patientFilter }
      });
      setRecords(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, patientFilter, showToast]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    const t = setTimeout(fetchRecords, 200);
    return () => clearTimeout(t);
  }, [fetchRecords]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...INITIAL_FORM,
      patient_id: patients[0]?.patient_id || '',
      doctor_id: doctors[0]?.doctor_id || ''
    });
    setModalOpen(true);
  };

  const openEdit = (rec) => {
    setEditing(rec);
    setForm({
      patient_id: rec.patient_id,
      doctor_id: rec.doctor_id,
      consultation_date: String(rec.consultation_date).slice(0, 10),
      symptoms: rec.symptoms,
      diagnosis: rec.diagnosis,
      treatment: rec.treatment,
      vital_signs: rec.vital_signs || '',
      follow_up_date: rec.follow_up_date ? String(rec.follow_up_date).slice(0, 10) : ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        await api.put(`/medical-records/${editing.record_id}`, form);
        showToast('Medical record updated.');
      } else {
        await api.post('/medical-records', form);
        showToast('Medical record created.');
      }
      setModalOpen(false);
      fetchRecords();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/medical-records/${deleteTarget.record_id}`);
      showToast('Medical record deleted.');
      setDeleteTarget(null);
      fetchRecords();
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
          <h2 className="text-2xl font-bold text-slate-900">Medical Records (EMR)</h2>
          <p className="text-sm text-slate-500">
            Patient diagnoses, symptoms, vitals, and treatment histories ({records.length} records)
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> Add Medical Record
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient, diagnosis, symptoms, doctor..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
          />
        </div>
        <select
          value={patientFilter}
          onChange={(e) => setPatientFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="">All Patients</option>
          {patients.map((p) => (
            <option key={p.patient_id} value={p.patient_id}>
              {p.patient_code} — {p.full_name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : records.length === 0 ? (
        <EmptyState icon={FileHeart} title="No medical records found" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Date</th>
                  <th className="px-5 py-3.5 font-semibold">Patient</th>
                  <th className="px-5 py-3.5 font-semibold">Doctor</th>
                  <th className="px-5 py-3.5 font-semibold">Diagnosis</th>
                  <th className="px-5 py-3.5 font-semibold">Treatment Summary</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.record_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">{formatDate(r.consultation_date)}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{r.patient_name}</div>
                      <div className="text-xs text-medical-700">{r.patient_code}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{r.doctor_name}</div>
                      <div className="text-xs text-slate-400">{r.department_name}</div>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900 max-w-xs">{r.diagnosis}</td>
                    <td className="px-5 py-3.5 text-slate-600 max-w-xs truncate">{r.treatment}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewRecord(r)}
                          title="View Details"
                          className="p-2 rounded-lg text-medical-600 hover:bg-medical-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          title="Edit"
                          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            title="Delete"
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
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
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Medical Record' : 'New Medical Record'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
            <select
              required
              disabled={Boolean(editing)}
              value={form.patient_id}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white disabled:bg-slate-100"
            >
              {patients.map((p) => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.patient_code} — {p.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Attending Doctor *</label>
            <select
              required
              disabled={Boolean(editing)}
              value={form.doctor_id}
              onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white disabled:bg-slate-100"
            >
              {doctors.map((d) => (
                <option key={d.doctor_id} value={d.doctor_id}>
                  {d.full_name} ({d.department_name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Date *</label>
            <input
              required
              type="date"
              value={form.consultation_date}
              onChange={(e) => setForm({ ...form, consultation_date: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-up Date</label>
            <input
              type="date"
              value={form.follow_up_date}
              onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosis *</label>
            <input
              required
              type="text"
              value={form.diagnosis}
              onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Symptoms *</label>
            <textarea
              required
              rows={2}
              value={form.symptoms}
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Plan *</label>
            <textarea
              required
              rows={2}
              value={form.treatment}
              onChange={(e) => setForm({ ...form, treatment: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Vital Signs</label>
            <input
              type="text"
              value={form.vital_signs}
              onChange={(e) => setForm({ ...form, vital_signs: e.target.value })}
              placeholder="e.g., BP: 120/80 mmHg, HR: 74 bpm, Temp: 98.6 F"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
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
              className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl"
            >
              {submitting ? 'Saving...' : editing ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal
        isOpen={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title="Clinical Consultation Record"
        size="md"
      >
        {viewRecord && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-medical-50 border border-medical-100 flex justify-between">
              <div>
                <p className="font-bold text-slate-900">{viewRecord.patient_name}</p>
                <p className="text-xs text-medical-700">{viewRecord.patient_code}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-slate-800">{viewRecord.doctor_name}</p>
                <p className="text-xs text-slate-500">{formatDate(viewRecord.consultation_date)}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Diagnosis</p>
              <p className="font-semibold text-slate-900 mt-0.5">{viewRecord.diagnosis}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Symptoms</p>
              <p className="text-slate-700 mt-0.5">{viewRecord.symptoms}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Treatment</p>
              <p className="text-slate-700 mt-0.5">{viewRecord.treatment}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Vital Signs</p>
                <p className="text-slate-700 mt-0.5">{viewRecord.vital_signs || 'Not recorded'}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Follow-up Date</p>
                <p className="text-slate-700 mt-0.5">{formatDate(viewRecord.follow_up_date)}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Medical Record"
        message="Are you sure you want to delete this medical record?"
        confirmLabel="Delete"
      />
    </div>
  );
}
