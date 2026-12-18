const { pool, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { assertRequired } = require('../utils/helpers');

const listBills = asyncHandler(async (req, res) => {
  const { search = '', payment_status = '' } = req.query;
  const conditions = [];
  const params = [];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push('(invoice_number LIKE ? OR patient_name LIKE ? OR patient_code LIKE ?)');
    params.push(like, like, like);
  }
  if (payment_status) {
    conditions.push('payment_status = ?');
    params.push(payment_status);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT * FROM v_billing_summary ${whereClause} ORDER BY bill_date DESC, bill_id DESC`,
    params
  );

  res.json({ data: rows });
});

const getBillById = asyncHandler(async (req, res) => {
  const billId = Number(req.params.id);
  const [billRows] = await pool.query(
    `SELECT
       b.*,
       p.patient_code,
       p.full_name AS patient_name,
       p.gender AS patient_gender,
       p.age AS patient_age,
       p.phone AS patient_phone,
       p.email AS patient_email,
       p.address AS patient_address
     FROM Bills b
     INNER JOIN Patients p ON b.patient_id = p.patient_id
     WHERE b.bill_id = ?`,
    [billId]
  );

  if (billRows.length === 0) {
    throw new AppError('Invoice not found.', 404);
  }

  const [[items], [payments]] = await Promise.all([
    pool.query('SELECT * FROM Bill_Items WHERE bill_id = ? ORDER BY bill_item_id ASC', [billId]),
    pool.query(
      `SELECT pay.*, u.full_name AS received_by_name
       FROM Payments pay
       LEFT JOIN Users u ON pay.received_by = u.user_id
       WHERE pay.bill_id = ?
       ORDER BY pay.payment_date DESC`,
      [billId]
    )
  ]);

  res.json({
    bill: billRows[0],
    items,
    payments
  });
});

const createBill = asyncHandler(async (req, res) => {
  const missing = assertRequired(req.body, ['patient_id']);
  if (missing.length > 0) {
    throw new AppError('Patient selection is required.', 400);
  }

  const {
    patient_id,
    admission_id = null,
    appointment_id = null,
    bill_date = null,
    consultation_charges = 0,
    room_charges = 0,
    medicine_charges = 0,
    other_charges = 0,
    notes = '',
    items = []
  } = req.body;

  const cCharge = Number(consultation_charges) || 0;
  const rCharge = Number(room_charges) || 0;
  const mCharge = Number(medicine_charges) || 0;
  const oCharge = Number(other_charges) || 0;

  if (cCharge < 0 || rCharge < 0 || mCharge < 0 || oCharge < 0) {
    throw new AppError('Charges cannot be negative.', 400);
  }

  const totalAmount = Number((cCharge + rCharge + mCharge + oCharge).toFixed(2));
  if (totalAmount <= 0) {
    throw new AppError('Total bill amount must be greater than zero.', 400);
  }

  const createdBill = await withTransaction(async (conn) => {
    const [maxRows] = await conn.query('SELECT COALESCE(MAX(bill_id), 0) AS maxId FROM Bills');
    const seq = String(Number(maxRows[0].maxId) + 1).padStart(4, '0');
    const year = new Date().getFullYear();
    const invoiceNumber = `INV-${year}-${seq}`;

    const [result] = await conn.query(
      `INSERT INTO Bills (
        invoice_number, patient_id, admission_id, appointment_id, bill_date,
        consultation_charges, room_charges, medicine_charges, other_charges,
        total_amount, paid_amount, pending_balance, payment_status, notes
      ) VALUES (?, ?, ?, ?, COALESCE(?, CURRENT_DATE), ?, ?, ?, ?, ?, 0.00, ?, 'Pending', ?)`,
      [
        invoiceNumber,
        Number(patient_id),
        admission_id ? Number(admission_id) : null,
        appointment_id ? Number(appointment_id) : null,
        bill_date || null,
        cCharge,
        rCharge,
        mCharge,
        oCharge,
        totalAmount,
        totalAmount,
        notes.trim() || null
      ]
    );

    const billId = result.insertId;

    // Insert detailed Bill_Items either from explicit items or auto-derived from charge categories
    const billItemsToInsert =
      Array.isArray(items) && items.length > 0
        ? items
        : [
            cCharge > 0 && { category: 'Consultation', description: 'Doctor Consultation Fee', quantity: 1, unit_price: cCharge },
            rCharge > 0 && { category: 'Room', description: 'Room & Bed Accommodation', quantity: 1, unit_price: rCharge },
            mCharge > 0 && { category: 'Medicine', description: 'Pharmacy & Medications', quantity: 1, unit_price: mCharge },
            oCharge > 0 && { category: 'Other', description: 'Diagnostics & Hospital Services', quantity: 1, unit_price: oCharge }
          ].filter(Boolean);

    for (const item of billItemsToInsert) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const price = Number(item.unit_price) || 0;
      const lineTotal = Number((qty * price).toFixed(2));
      await conn.query(
        `INSERT INTO Bill_Items (bill_id, category, description, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [billId, item.category, item.description, qty, price, lineTotal]
      );
    }

    const [billRows] = await conn.query('SELECT * FROM v_billing_summary WHERE bill_id = ?', [billId]);
    return billRows[0];
  });

  res.status(201).json({ message: 'Invoice generated successfully.', bill: createdBill });
});

const recordPayment = asyncHandler(async (req, res) => {
  const billId = Number(req.params.id);
  const { amount, payment_method, transaction_reference = '', notes = '' } = req.body;

  const payAmount = Number(amount);
  if (!payAmount || payAmount <= 0) {
    throw new AppError('Payment amount must be greater than zero.', 400);
  }
  if (!['Cash', 'Card', 'UPI', 'Bank Transfer', 'Insurance'].includes(payment_method)) {
    throw new AppError('Invalid payment method.', 400);
  }

  const updatedBill = await withTransaction(async (conn) => {
    const [billRows] = await conn.query('SELECT * FROM Bills WHERE bill_id = ? FOR UPDATE', [billId]);
    if (billRows.length === 0) {
      throw new AppError('Bill not found.', 404);
    }

    const bill = billRows[0];
    const pending = Number(bill.pending_balance);
    if (pending <= 0) {
      throw new AppError('This bill is already fully paid.', 400);
    }
    if (payAmount > pending + 0.01) {
      throw new AppError(`Payment amount (₹${payAmount}) exceeds pending balance (₹${pending}).`, 400);
    }

    // Trigger trg_payment_update_bill automatically updates Bills.paid_amount, pending_balance & payment_status
    // (explicitly recalculate as well for managed cloud MySQL instances that restrict triggers)
    await conn.query(
      `INSERT INTO Payments (bill_id, payment_date, amount, payment_method, transaction_reference, received_by, notes)
       VALUES (?, NOW(), ?, ?, ?, ?, ?)`,
      [billId, payAmount, payment_method, transaction_reference.trim() || null, req.user.user_id, notes.trim() || null]
    );

    const [sumRows] = await conn.query(
      'SELECT COALESCE(SUM(amount), 0.00) AS total_paid FROM Payments WHERE bill_id = ?',
      [billId]
    );
    const totalPaid = Number(sumRows[0].total_paid);
    const totalAmt = Number(bill.total_amount);
    const newPending = Math.max(Number((totalAmt - totalPaid).toFixed(2)), 0);
    const newStatus = newPending <= 0 ? 'Paid' : totalPaid > 0 ? 'Partially Paid' : 'Pending';

    await conn.query(
      'UPDATE Bills SET paid_amount = ?, pending_balance = ?, payment_status = ? WHERE bill_id = ?',
      [totalPaid, newPending, newStatus, billId]
    );

    const [refreshed] = await conn.query('SELECT * FROM v_billing_summary WHERE bill_id = ?', [billId]);
    return refreshed[0];
  });

  res.status(201).json({ message: 'Payment recorded successfully.', bill: updatedBill });
});

const deleteBill = asyncHandler(async (req, res) => {
  const billId = Number(req.params.id);
  const [payRows] = await pool.query('SELECT COUNT(*) AS cnt FROM Payments WHERE bill_id = ?', [billId]);
  if (payRows[0].cnt > 0) {
    throw new AppError('Cannot delete an invoice that already has recorded payments.', 409);
  }
  const [result] = await pool.query('DELETE FROM Bills WHERE bill_id = ?', [billId]);
  if (result.affectedRows === 0) {
    throw new AppError('Invoice not found.', 404);
  }
  res.json({ message: 'Invoice deleted successfully.' });
});

module.exports = {
  listBills,
  getBillById,
  createBill,
  recordPayment,
  deleteBill
};
