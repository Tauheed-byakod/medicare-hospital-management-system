import React, { useCallback, useEffect, useState } from 'react';
import { Pill, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const EMPTY_ITEM = {
  medicine_name: '',
  dosage: '',
  frequency: '',
  duration: '',
  instructions: ''
};

export default function PrescriptionsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [prescriptions, setPrescriptions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [prescribedDate, setPrescribedDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ ...EMPTY_ITEM }]);
  const [submitting, setSubmitting] = useState(false);

  const [printRx, setPrintRx] = useState(null);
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

  const fetchPrescriptions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/prescriptions', { params: { search } });
      setPrescriptions(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    const t = setTimeout(fetchPrescriptions, 200);
    return () => clearTimeout(t);
  }, [fetchPrescriptions]);

  const openCreateModal = () => {
    setPatientId(patients[0]?.patient_id || '');
    setDoctorId(doctors[0]?.doctor_id || '');
    setPrescribedDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setItems([{ ...EMPTY_ITEM }]);
    setModalOpen(true);
  };

  const updateItem = (idx, field, value) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [field]: value } : it)));
  };

  const addItemRow = () => setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  const removeItemRow = (idx) => setItems((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/prescriptions', {
        patient_id: patientId,
        doctor_id: doctorId,
        prescribed_date: prescribedDate,
        notes,
        items
      });
      showToast('Prescription created successfully.');
      setModalOpen(false);
      fetchPrescriptions();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/prescriptions/${deleteTarget.prescription_id}`);
      showToast('Prescription deleted.');
      setDeleteTarget(null);
      fetchPrescriptions();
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
          <h2 className="text-2xl font-bold text-slate-900">Prescription Management</h2>
          <p className="text-sm text-slate-500">
            Digital multi-medicine prescriptions stored transactionally across Prescriptions & Prescription_Items
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> Create Prescription
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search RX code, patient, doctor..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : prescriptions.length === 0 ? (
        <EmptyState icon={Pill} title="No prescriptions found" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {prescriptions.map((rx) => (
            <div
              key={rx.prescription_id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-medical-50 text-medical-700 text-xs font-bold">
                        {rx.prescription_code}
                      </span>
                      <span className="text-xs text-slate-400">{formatDate(rx.prescribed_date)}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1.5">
                      {rx.patient_name}{' '}
                      <span className="text-xs font-normal text-slate-500">({rx.patient_code})</span>
                    </h3>
                    <p className="text-xs text-slate-500">
                      Prescribed by <strong className="text-slate-700">{rx.doctor_name}</strong> · {rx.department_name}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setPrintRx(rx)}
                      title="Print / View Prescription"
                      className="p-2 rounded-lg text-medical-600 hover:bg-medical-50"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rx)}
                        title="Delete Prescription"
                        className="p-2 rounded-lg text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Medicines Table */}
                <div className="mt-3 space-y-2">
                  {rx.items.map((item) => (
                    <div
                      key={item.item_id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-800">
                          {item.medicine_name}{' '}
                          <span className="text-medical-700 font-medium">({item.dosage})</span>
                        </p>
                        {item.instructions && <p className="text-slate-500 mt-0.5">{item.instructions}</p>}
                      </div>
                      <div className="text-right text-slate-600 shrink-0 ml-3">
                        <p className="font-medium">{item.frequency}</p>
                        <p className="text-[11px] text-slate-400">{item.duration}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {rx.notes && (
                <p className="mt-3 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
                  <strong className="text-slate-700">Note:</strong> {rx.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Prescription Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Prescription"
        subtitle="Saves prescription header and medicine items inside an ACID MySQL transaction"
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
              <select
                required
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {patients.map((p) => (
                  <option key={p.patient_id} value={p.patient_id}>
                    {p.patient_code} — {p.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor *</label>
              <select
                required
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {doctors.map((d) => (
                  <option key={d.doctor_id} value={d.doctor_id}>
                    {d.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
              <input
                required
                type="date"
                value={prescribedDate}
                onChange={(e) => setPrescribedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Medicines</h4>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-medical-600 hover:text-medical-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Medicine
              </button>
            </div>

            {items.map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  required
                  type="text"
                  placeholder="Medicine name *"
                  value={item.medicine_name}
                  onChange={(e) => updateItem(idx, 'medicine_name', e.target.value)}
                  className="sm:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  required
                  type="text"
                  placeholder="Dosage (e.g. 500mg) *"
                  value={item.dosage}
                  onChange={(e) => updateItem(idx, 'dosage', e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  required
                  type="text"
                  placeholder="Frequency (e.g. Twice daily) *"
                  value={item.frequency}
                  onChange={(e) => updateItem(idx, 'frequency', e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  required
                  type="text"
                  placeholder="Duration (e.g. 7 days) *"
                  value={item.duration}
                  onChange={(e) => updateItem(idx, 'duration', e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <input
                  type="text"
                  placeholder="Instructions"
                  value={item.instructions}
                  onChange={(e) => updateItem(idx, 'instructions', e.target.value)}
                  className="sm:col-span-2 px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                />
                <div className="sm:col-span-1 flex justify-end">
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">General Instructions / Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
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
              {submitting ? 'Saving...' : 'Save Prescription'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Printable Prescription Modal */}
      <Modal
        isOpen={Boolean(printRx)}
        onClose={() => setPrintRx(null)}
        title="Printable Prescription"
        size="lg"
        hideHeader
      >
        {printRx && (
          <div className="print-only-area space-y-6">
            <div className="flex items-start justify-between border-b-2 border-medical-600 pb-4">
              <div>
                <h2 className="text-xl font-bold text-medical-700">MediCare Hospital & Research Centre</h2>
                <p className="text-xs text-slate-500">Outpatient & Inpatient Digital Prescription</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold text-slate-900 text-sm">{printRx.prescription_code}</p>
                <p className="text-slate-500">Date: {formatDate(printRx.prescribed_date)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl">
              <div>
                <p className="text-xs text-slate-500">Patient</p>
                <p className="font-bold text-slate-900">{printRx.patient_name}</p>
                <p className="text-xs text-slate-600">{printRx.patient_code}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Prescribing Physician</p>
                <p className="font-bold text-slate-900">{printRx.doctor_name}</p>
                <p className="text-xs text-slate-600">{printRx.department_name}</p>
              </div>
            </div>

            <table className="w-full text-sm text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Medicine</th>
                  <th className="px-4 py-2.5">Dosage</th>
                  <th className="px-4 py-2.5">Frequency</th>
                  <th className="px-4 py-2.5">Duration</th>
                  <th className="px-4 py-2.5">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {printRx.items.map((it) => (
                  <tr key={it.item_id}>
                    <td className="px-4 py-2.5 font-semibold">{it.medicine_name}</td>
                    <td className="px-4 py-2.5">{it.dosage}</td>
                    <td className="px-4 py-2.5">{it.frequency}</td>
                    <td className="px-4 py-2.5">{it.duration}</td>
                    <td className="px-4 py-2.5 text-slate-600">{it.instructions || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {printRx.notes && (
              <p className="text-xs text-slate-600 bg-medical-50 p-3 rounded-xl">
                <strong>Doctor Advice:</strong> {printRx.notes}
              </p>
            )}

            <div className="no-print flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPrintRx(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl"
              >
                <Printer className="w-4 h-4" /> Print Prescription
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Prescription"
        message={`Delete prescription ${deleteTarget?.prescription_code}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
