import React, { useCallback, useEffect, useState } from 'react';
import { BedDouble, LogOut, Plus, UserCheck, Wrench } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function RoomsBedsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('beds');
  const [rooms, setRooms] = useState([]);
  const [beds, setBeds] = useState([]);
  const [admissions, setAdmissions] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [roomTypeFilter, setRoomTypeFilter] = useState('');
  const [bedStatusFilter, setBedStatusFilter] = useState('');

  // Admit modal
  const [admitModalOpen, setAdmitModalOpen] = useState(false);
  const [admitForm, setAdmitForm] = useState({
    patient_id: '',
    bed_id: '',
    admitting_doctor_id: '',
    admission_reason: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Discharge confirm
  const [dischargeTarget, setDischargeTarget] = useState(null);
  const [dischargeNotes, setDischargeNotes] = useState('');

  // Room & Bed creation modals (Admin)
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomForm, setRoomForm] = useState({
    room_number: '',
    room_type: 'General Ward',
    department_id: '',
    floor: '1st Floor',
    daily_rate: '1500',
    description: '',
    initial_beds: '2'
  });

  const [bedModalOpen, setBedModalOpen] = useState(false);
  const [bedForm, setBedForm] = useState({ room_id: '', bed_number: '' });

  const fetchLookups = useCallback(async () => {
    try {
      const patRes = await api.get('/patients', { params: { limit: 100 } });
      const docRes = await api.get('/doctors');
      const deptRes = await api.get('/departments');
      setPatients(patRes.data.data);
      setDoctors(docRes.data.data);
      setDepartments(deptRes.data.data);
    } catch {
      // handled silently if unmounted
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const roomRes = await api.get('/rooms');
      const bedRes = await api.get('/beds', { params: { room_type: roomTypeFilter, status: bedStatusFilter } });
      const admRes = await api.get('/admissions');
      setRooms(roomRes.data.data);
      setBeds(bedRes.data.data);
      setAdmissions(admRes.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [roomTypeFilter, bedStatusFilter, showToast]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openAdmitForBed = (bedId = '') => {
    const firstAvailable = bedId || beds.find((b) => b.bed_status === 'Available')?.bed_id || '';
    setAdmitForm({
      patient_id: patients[0]?.patient_id || '',
      bed_id: firstAvailable,
      admitting_doctor_id: doctors[0]?.doctor_id || '',
      admission_reason: ''
    });
    setAdmitModalOpen(true);
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admissions/admit', admitForm);
      showToast('Patient admitted and bed marked Occupied automatically.');
      setAdmitModalOpen(false);
      fetchAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDischarge = async () => {
    if (!dischargeTarget) return;
    setSubmitting(true);
    try {
      await api.post(`/admissions/${dischargeTarget.admission_id}/discharge`, {
        discharge_notes: dischargeNotes
      });
      showToast('Patient discharged and bed marked Available automatically.');
      setDischargeTarget(null);
      setDischargeNotes('');
      fetchAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleBedMaintenance = async (bed) => {
    const nextStatus = bed.bed_status === 'Maintenance' ? 'Available' : 'Maintenance';
    try {
      await api.patch(`/beds/${bed.bed_id}/status`, { status: nextStatus });
      showToast(`Bed ${bed.room_number}-${bed.bed_number} set to ${nextStatus}.`);
      fetchAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/rooms', roomForm);
      showToast('Room and initial beds created.');
      setRoomModalOpen(false);
      fetchAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBed = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/beds', bedForm);
      showToast('Bed added to room.');
      setBedModalOpen(false);
      fetchAll();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalBeds = beds.length;
  const availableCount = beds.filter((b) => b.bed_status === 'Available').length;
  const occupiedCount = beds.filter((b) => b.bed_status === 'Occupied').length;
  const maintenanceCount = beds.filter((b) => b.bed_status === 'Maintenance').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Rooms, Beds & Admissions</h2>
          <p className="text-sm text-slate-500">
            Live bed availability synchronized automatically via MySQL admission/discharge triggers
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openAdmitForBed()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs"
          >
            <UserCheck className="w-4 h-4" /> Admit Patient
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setRoomForm({
                    room_number: '',
                    room_type: 'General Ward',
                    department_id: departments[0]?.department_id || '',
                    floor: '1st Floor',
                    daily_rate: '1500',
                    description: '',
                    initial_beds: '2'
                  });
                  setRoomModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl"
              >
                <Plus className="w-4 h-4" /> Add Room
              </button>
              <button
                type="button"
                onClick={() => {
                  setBedForm({ room_id: rooms[0]?.room_id || '', bed_number: '' });
                  setBedModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl"
              >
                <Plus className="w-4 h-4" /> Add Bed
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs font-semibold text-slate-500">Total Beds (Filtered)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{totalBeds}</p>
        </div>
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
          <p className="text-xs font-semibold text-emerald-700">Available</p>
          <p className="text-2xl font-bold text-emerald-800 mt-1">{availableCount}</p>
        </div>
        <div className="bg-rose-50/70 rounded-2xl border border-rose-200 p-4">
          <p className="text-xs font-semibold text-rose-700">Occupied</p>
          <p className="text-2xl font-bold text-rose-800 mt-1">{occupiedCount}</p>
        </div>
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4">
          <p className="text-xs font-semibold text-amber-700">Maintenance</p>
          <p className="text-2xl font-bold text-amber-800 mt-1">{maintenanceCount}</p>
        </div>
      </div>

      {/* Tabs + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex gap-2">
          {[
            { id: 'beds', label: 'Bed Allocation Board' },
            { id: 'admissions', label: 'Admissions & Discharges' },
            { id: 'rooms', label: 'Hospital Rooms' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-medical-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'beds' && (
          <div className="flex gap-2">
            <select
              value={roomTypeFilter}
              onChange={(e) => setRoomTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Room Types</option>
              <option value="General Ward">General Ward</option>
              <option value="Private Room">Private Room</option>
              <option value="ICU">ICU</option>
              <option value="Emergency">Emergency</option>
            </select>
            <select
              value={bedStatusFilter}
              onChange={(e) => setBedStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
            >
              <option value="">All Bed Statuses</option>
              <option value="Available">Available</option>
              <option value="Occupied">Occupied</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'beds' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {beds.map((bed) => (
            <div
              key={bed.bed_id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BedDouble className="w-4 h-4 text-medical-600" />
                    <span className="font-bold text-slate-900">
                      {bed.room_number} · {bed.bed_number}
                    </span>
                  </div>
                  <StatusBadge status={bed.bed_status} />
                </div>

                <p className="text-xs text-slate-500 mt-1.5">
                  {bed.room_type} · {bed.floor} · {formatCurrency(bed.daily_rate)}/day
                </p>

                {bed.bed_status === 'Occupied' && bed.patient_name ? (
                  <div className="mt-3 p-2.5 rounded-xl bg-rose-50/70 border border-rose-100 text-xs">
                    <p className="font-semibold text-slate-900">{bed.patient_name}</p>
                    <p className="text-slate-600">
                      {bed.patient_code} · {bed.admitting_doctor_name}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Admitted: {formatDate(bed.admission_date)}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-slate-400 italic">
                    {bed.bed_status === 'Available' ? 'Ready for patient allocation' : 'Under maintenance'}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {bed.bed_status === 'Available' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openAdmitForBed(bed.bed_id)}
                      className="flex-1 py-1.5 px-3 rounded-lg bg-medical-600 hover:bg-medical-700 text-white text-xs font-semibold"
                    >
                      Allocate Bed
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBedMaintenance(bed)}
                      title="Mark Maintenance"
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {bed.bed_status === 'Occupied' && bed.admission_id && (
                  <button
                    type="button"
                    onClick={() => setDischargeTarget(bed)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Discharge Patient
                  </button>
                )}
                {bed.bed_status === 'Maintenance' && (
                  <button
                    type="button"
                    onClick={() => toggleBedMaintenance(bed)}
                    className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Mark Available
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'admissions' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Room / Bed</th>
                  <th className="px-5 py-3.5">Admitting Doctor</th>
                  <th className="px-5 py-3.5">Admitted</th>
                  <th className="px-5 py-3.5">Discharged</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.map((adm) => (
                  <tr key={adm.admission_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{adm.patient_name}</div>
                      <div className="text-xs text-slate-400">{adm.patient_code}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-800">
                        {adm.room_number} - {adm.bed_number}
                      </div>
                      <div className="text-xs text-slate-500">{adm.room_type}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{adm.doctor_name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDate(adm.admission_date)}</td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDate(adm.discharge_date)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={adm.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {adm.status === 'Admitted' && (
                        <button
                          type="button"
                          onClick={() => setDischargeTarget(adm)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900"
                        >
                          Discharge
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5">Room No</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Floor</th>
                  <th className="px-5 py-3.5">Daily Rate</th>
                  <th className="px-5 py-3.5">Beds (Avail / Total)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rooms.map((r) => (
                  <tr key={r.room_id}>
                    <td className="px-5 py-3.5 font-bold text-medical-700">{r.room_number}</td>
                    <td className="px-5 py-3.5 font-medium text-slate-800">{r.room_type}</td>
                    <td className="px-5 py-3.5 text-slate-600">{r.department_name || 'General'}</td>
                    <td className="px-5 py-3.5 text-slate-600">{r.floor}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{formatCurrency(r.daily_rate)}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-700">
                      {r.available_beds} / {r.total_beds}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admit Patient Modal */}
      <Modal
        isOpen={admitModalOpen}
        onClose={() => setAdmitModalOpen(false)}
        title="Admit Patient & Allocate Bed"
        subtitle="Transactionally assigns bed and triggers automatic Occupied status update"
        size="md"
      >
        <form onSubmit={handleAdmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
            <select
              required
              value={admitForm.patient_id}
              onChange={(e) => setAdmitForm({ ...admitForm, patient_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {patients.map((p) => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.patient_code} — {p.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Available Bed *</label>
            <select
              required
              value={admitForm.bed_id}
              onChange={(e) => setAdmitForm({ ...admitForm, bed_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {beds
                .filter((b) => b.bed_status === 'Available')
                .map((b) => (
                  <option key={b.bed_id} value={b.bed_id}>
                    {b.room_number} - {b.bed_number} ({b.room_type} · {formatCurrency(b.daily_rate)}/day)
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Admitting Doctor *</label>
            <select
              required
              value={admitForm.admitting_doctor_id}
              onChange={(e) => setAdmitForm({ ...admitForm, admitting_doctor_id: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {doctors.map((d) => (
                <option key={d.doctor_id} value={d.doctor_id}>
                  {d.full_name} ({d.department_name})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Reason *</label>
            <textarea
              required
              rows={2}
              value={admitForm.admission_reason}
              onChange={(e) => setAdmitForm({ ...admitForm, admission_reason: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setAdmitModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl"
            >
              {submitting ? 'Admitting...' : 'Confirm Admission'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Discharge Dialog */}
      <Modal
        isOpen={Boolean(dischargeTarget)}
        onClose={() => setDischargeTarget(null)}
        title="Discharge Patient"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Discharge <strong>{dischargeTarget?.patient_name}</strong> from bed{' '}
            <strong>
              {dischargeTarget?.room_number}-{dischargeTarget?.bed_number}
            </strong>
            ? The bed will automatically become Available.
          </p>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Discharge Summary Notes</label>
            <textarea
              rows={2}
              value={dischargeNotes}
              onChange={(e) => setDischargeNotes(e.target.value)}
              placeholder="Optional discharge instructions..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDischargeTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleDischarge}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-xl"
            >
              {submitting ? 'Discharging...' : 'Confirm Discharge'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Add Room Modal (Admin) */}
      <Modal isOpen={roomModalOpen} onClose={() => setRoomModalOpen(false)} title="Add Hospital Room" size="md">
        <form onSubmit={handleCreateRoom} className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Number *</label>
            <input
              required
              type="text"
              placeholder="e.g. PR-204"
              value={roomForm.room_number}
              onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Type *</label>
            <select
              value={roomForm.room_type}
              onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              <option value="General Ward">General Ward</option>
              <option value="Private Room">Private Room</option>
              <option value="ICU">ICU</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
            <select
              value={roomForm.department_id}
              onChange={(e) => setRoomForm({ ...roomForm, department_id: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.department_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Floor *</label>
            <input
              required
              type="text"
              value={roomForm.floor}
              onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Rate (₹) *</label>
            <input
              required
              type="number"
              min="0"
              value={roomForm.daily_rate}
              onChange={(e) => setRoomForm({ ...roomForm, daily_rate: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Beds *</label>
            <input
              required
              type="number"
              min="1"
              max="10"
              value={roomForm.initial_beds}
              onChange={(e) => setRoomForm({ ...roomForm, initial_beds: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setRoomModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 rounded-xl">
              Create Room
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Bed Modal (Admin) */}
      <Modal isOpen={bedModalOpen} onClose={() => setBedModalOpen(false)} title="Add Bed to Room" size="sm">
        <form onSubmit={handleCreateBed} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room *</label>
            <select
              required
              value={bedForm.room_id}
              onChange={(e) => setBedForm({ ...bedForm, room_id: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
            >
              {rooms.map((r) => (
                <option key={r.room_id} value={r.room_id}>
                  {r.room_number} ({r.room_type})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bed Number *</label>
            <input
              required
              type="text"
              placeholder="e.g. B5"
              value={bedForm.bed_number}
              onChange={(e) => setBedForm({ ...bedForm, bed_number: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setBedModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 rounded-xl">
              Add Bed
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
