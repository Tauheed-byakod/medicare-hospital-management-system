import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, DollarSign, Plus, Printer, Search, Trash2 } from 'lucide-react';
import api, { formatCurrency, formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function BillingPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [bills, setBills] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Generate Bill Modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billForm, setBillForm] = useState({
    patient_id: '',
    bill_date: new Date().toISOString().slice(0, 10),
    consultation_charges: '800',
    room_charges: '0',
    medicine_charges: '0',
    other_charges: '0',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Payment Modal
  const [payBill, setPayBill] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    payment_method: 'UPI',
    transaction_reference: '',
    notes: ''
  });

  // Invoice Print Modal
  const [invoiceData, setInvoiceData] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchLookups = useCallback(async () => {
    try {
      const res = await api.get('/patients', { params: { limit: 100 } });
      setPatients(res.data.data);
    } catch {
      // handled on main call
    }
  }, []);

  const fetchBills = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/bills', {
        params: { search, payment_status: statusFilter }
      });
      setBills(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, showToast]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    const t = setTimeout(fetchBills, 200);
    return () => clearTimeout(t);
  }, [fetchBills]);

  const computedTotal =
    (Number(billForm.consultation_charges) || 0) +
    (Number(billForm.room_charges) || 0) +
    (Number(billForm.medicine_charges) || 0) +
    (Number(billForm.other_charges) || 0);

  const openCreateBill = () => {
    setBillForm({
      patient_id: patients[0]?.patient_id || '',
      bill_date: new Date().toISOString().slice(0, 10),
      consultation_charges: '800',
      room_charges: '0',
      medicine_charges: '0',
      other_charges: '0',
      notes: ''
    });
    setBillModalOpen(true);
  };

  const handleCreateBill = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/bills', billForm);
      showToast('Patient bill generated successfully.');
      setBillModalOpen(false);
      fetchBills();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openPaymentModal = (bill) => {
    setPayBill(bill);
    setPayForm({
      amount: String(bill.pending_balance),
      payment_method: 'UPI',
      transaction_reference: '',
      notes: ''
    });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(`/bills/${payBill.bill_id}/payments`, payForm);
      showToast('Payment recorded and bill balance updated.');
      setPayBill(null);
      fetchBills();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openInvoice = async (billId) => {
    try {
      const res = await api.get(`/bills/${billId}`);
      setInvoiceData(res.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/bills/${deleteTarget.bill_id}`);
      showToast('Invoice deleted.');
      setDeleteTarget(null);
      fetchBills();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const totalBilled = bills.reduce((acc, b) => acc + Number(b.total_amount), 0);
  const totalCollected = bills.reduce((acc, b) => acc + Number(b.paid_amount), 0);
  const totalPending = bills.reduce((acc, b) => acc + Number(b.pending_balance), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Billing & Payments</h2>
          <p className="text-sm text-slate-500">
            Generate itemized patient invoices, record transactional payments, and print receipts
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateBill}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl shadow-xs"
        >
          <Plus className="w-4 h-4" /> Generate Bill
        </button>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card">
          <p className="text-xs font-semibold text-slate-500">Total Billed</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(totalBilled)}</p>
        </div>
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
          <p className="text-xs font-semibold text-emerald-700">Total Collected</p>
          <p className="text-2xl font-bold text-emerald-800 mt-1">{formatCurrency(totalCollected)}</p>
        </div>
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4">
          <p className="text-xs font-semibold text-amber-700">Pending Balance</p>
          <p className="text-2xl font-bold text-amber-800 mt-1">{formatCurrency(totalPending)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number, patient name, PAT code..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
        >
          <option value="">All Payment Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : bills.length === 0 ? (
        <EmptyState icon={CreditCard} title="No invoices found" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3.5">Invoice #</th>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Paid</th>
                  <th className="px-5 py-3.5">Pending</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bills.map((b) => (
                  <tr key={b.bill_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-medical-700">{b.invoice_number}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{b.patient_name}</div>
                      <div className="text-xs text-slate-400">{b.patient_code}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{formatDate(b.bill_date)}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{formatCurrency(b.total_amount)}</td>
                    <td className="px-5 py-3.5 text-emerald-700 font-medium">{formatCurrency(b.paid_amount)}</td>
                    <td className="px-5 py-3.5 text-rose-700 font-semibold">{formatCurrency(b.pending_balance)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.payment_status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        {Number(b.pending_balance) > 0 && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(b)}
                            title="Record Payment"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-tealcare-600 hover:bg-tealcare-700 text-white text-xs font-semibold"
                          >
                            <DollarSign className="w-3.5 h-3.5" /> Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openInvoice(b.bill_id)}
                          title="View / Print Invoice"
                          className="p-2 rounded-lg text-medical-600 hover:bg-medical-50"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {isAdmin && Number(b.paid_amount) === 0 && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(b)}
                            title="Delete Unpaid Bill"
                            className="p-2 rounded-lg text-red-500 hover:bg-red-50"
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

      {/* Generate Bill Modal */}
      <Modal
        isOpen={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title="Generate Patient Bill"
        subtitle="Creates Bills + itemized Bill_Items inside an ACID transaction"
        size="lg"
      >
        <form onSubmit={handleCreateBill} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Patient *</label>
            <select
              required
              value={billForm.patient_id}
              onChange={(e) => setBillForm({ ...billForm, patient_id: e.target.value })}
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
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bill Date *</label>
            <input
              required
              type="date"
              value={billForm.bill_date}
              onChange={(e) => setBillForm({ ...billForm, bill_date: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Consultation Charges (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={billForm.consultation_charges}
              onChange={(e) => setBillForm({ ...billForm, consultation_charges: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Charges (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={billForm.room_charges}
              onChange={(e) => setBillForm({ ...billForm, room_charges: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Medicine Charges (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={billForm.medicine_charges}
              onChange={(e) => setBillForm({ ...billForm, medicine_charges: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Other Service Charges (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={billForm.other_charges}
              onChange={(e) => setBillForm({ ...billForm, other_charges: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={billForm.notes}
              onChange={(e) => setBillForm({ ...billForm, notes: e.target.value })}
              placeholder="Optional billing description..."
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="sm:col-span-2 p-4 rounded-xl bg-medical-50 border border-medical-100 flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Calculated Total Amount</span>
            <span className="text-xl font-bold text-medical-700">{formatCurrency(computedTotal)}</span>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setBillModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 rounded-xl">
              {submitting ? 'Generating...' : 'Generate Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        isOpen={Boolean(payBill)}
        onClose={() => setPayBill(null)}
        title={`Record Payment — ${payBill?.invoice_number}`}
        subtitle="Uses row-level lock + MySQL trigger trg_payment_update_bill"
        size="sm"
      >
        {payBill && (
          <form onSubmit={handleRecordPayment} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 text-xs flex justify-between">
              <span className="text-slate-600">Pending Balance:</span>
              <span className="font-bold text-rose-700">{formatCurrency(payBill.pending_balance)}</span>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹) *</label>
              <input
                required
                type="number"
                min="1"
                max={payBill.pending_balance}
                step="0.01"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method *</label>
              <select
                value={payForm.payment_method}
                onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Insurance">Insurance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Transaction Reference</label>
              <input
                type="text"
                value={payForm.transaction_reference}
                onChange={(e) => setPayForm({ ...payForm, transaction_reference: e.target.value })}
                placeholder="UPI ID / Card / Receipt Ref"
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button type="button" onClick={() => setPayBill(null)} className="px-4 py-2 text-sm bg-slate-100 rounded-xl">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="px-5 py-2 text-sm font-semibold text-white bg-tealcare-600 rounded-xl">
                {submitting ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Invoice Modal */}
      <Modal
        isOpen={Boolean(invoiceData)}
        onClose={() => setInvoiceData(null)}
        title="Printable Invoice"
        size="xl"
        hideHeader
      >
        {invoiceData && (
          <div className="print-only-area space-y-6">
            <div className="flex items-start justify-between border-b-2 border-medical-600 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-medical-700">MediCare Hospital & Research Centre</h2>
                <p className="text-xs text-slate-500">Tax Invoice & Hospital Billing Statement</p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-slate-900">{invoiceData.bill.invoice_number}</p>
                <p className="text-xs text-slate-500">Date: {formatDate(invoiceData.bill.bill_date)}</p>
                <div className="mt-1">
                  <StatusBadge status={invoiceData.bill.payment_status} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm bg-slate-50 p-4 rounded-xl">
              <div>
                <p className="text-xs text-slate-500 uppercase font-semibold">Billed To</p>
                <p className="font-bold text-slate-900 mt-0.5">{invoiceData.bill.patient_name}</p>
                <p className="text-xs text-slate-600">
                  {invoiceData.bill.patient_code} · {invoiceData.bill.patient_gender}, {invoiceData.bill.patient_age} yrs
                </p>
                <p className="text-xs text-slate-500">{invoiceData.bill.patient_phone}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500 uppercase font-semibold">Address</p>
                <p className="text-xs text-slate-700 mt-0.5">{invoiceData.bill.patient_address}</p>
              </div>
            </div>

            <table className="w-full text-sm text-left border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-100 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Category</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">Unit Price</th>
                  <th className="px-4 py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {invoiceData.items.map((item) => (
                  <tr key={item.bill_item_id}>
                    <td className="px-4 py-2.5 font-medium text-slate-700">{item.category}</td>
                    <td className="px-4 py-2.5 text-slate-800">{item.description}</td>
                    <td className="px-4 py-2.5 text-right">{item.quantity}</td>
                    <td className="px-4 py-2.5 text-right">{formatCurrency(item.unit_price)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(item.line_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                  Payment Transactions ({invoiceData.payments.length})
                </h4>
                {invoiceData.payments.length === 0 ? (
                  <p className="text-xs text-slate-400">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    {invoiceData.payments.map((pay) => (
                      <div key={pay.payment_id} className="p-2 rounded-lg bg-slate-50 flex justify-between">
                        <span>
                          {pay.payment_method} ({pay.transaction_reference || 'Counter'}) · {formatDate(pay.payment_date)}
                        </span>
                        <span className="font-semibold text-emerald-700">{formatCurrency(pay.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-slate-50 p-4 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Bill Amount</span>
                  <span className="font-bold text-slate-900">{formatCurrency(invoiceData.bill.total_amount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Total Paid</span>
                  <span className="font-semibold">{formatCurrency(invoiceData.bill.paid_amount)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-bold text-rose-700">
                  <span>Pending Balance</span>
                  <span>{formatCurrency(invoiceData.bill.pending_balance)}</span>
                </div>
              </div>
            </div>

            <div className="no-print flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setInvoiceData(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-medical-600 hover:bg-medical-700 rounded-xl"
              >
                <Printer className="w-4 h-4" /> Print Invoice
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
        title="Delete Invoice"
        message={`Delete unpaid invoice ${deleteTarget?.invoice_number}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
