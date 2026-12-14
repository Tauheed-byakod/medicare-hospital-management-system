import React, { useCallback, useEffect, useState } from 'react';
import { Database, KeyRound, Plus, Shield, UserCog } from 'lucide-react';
import api, { formatDate, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';

export default function SettingsPage() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();

  // Password state
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);

  // Admin user management
  const [users, setUsers] = useState([]);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', full_name: '', email: '', password: '', role: 'Staff' });
  const [creatingUser, setCreatingUser] = useState(false);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.users);
    } catch {
      // handled silently
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setPwSaving(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      showToast('Password updated successfully.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setPwSaving(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreatingUser(true);
    try {
      await api.post('/auth/users', newUser);
      showToast('User account created.');
      setUserModalOpen(false);
      setNewUser({ username: '', full_name: '', email: '', password: '', role: 'Staff' });
      fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreatingUser(false);
    }
  };

  const handleToggleUser = async (targetUser) => {
    try {
      await api.patch(`/auth/users/${targetUser.user_id}/status`, { is_active: !targetUser.is_active });
      showToast(`Account ${targetUser.username} updated.`);
      fetchUsers();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings & Administration</h2>
        <p className="text-sm text-slate-500">Account security, role-based user access, and MySQL DBMS overview</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile & Change Password */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-medical-50 text-medical-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">My Account & Security</h3>
              <p className="text-xs text-slate-500">
                Signed in as <strong>{user?.full_name}</strong> ({user?.role})
              </p>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
              <input
                required
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                required
                type="password"
                minLength={6}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <button
              type="submit"
              disabled={pwSaving}
              className="px-5 py-2.5 bg-medical-600 hover:bg-medical-700 text-white text-sm font-semibold rounded-xl"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* DBMS Architecture Showcase */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card space-y-4">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-tealcare-50 text-tealcare-600 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">MySQL DBMS Architecture</h3>
              <p className="text-xs text-slate-500">Normalized 15-table schema powering MediCare HMS</p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-600">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="font-semibold text-slate-800">Active Database Views</p>
              <p className="mt-1">
                <code>v_patient_appointment_history</code>, <code>v_bed_occupancy_summary</code>,{' '}
                <code>v_billing_summary</code>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="font-semibold text-slate-800">Stored Procedures</p>
              <p className="mt-1">
                <code>sp_register_patient</code> (auto code + age calculation),{' '}
                <code>sp_get_department_stats</code>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="font-semibold text-slate-800">Consistency Triggers</p>
              <p className="mt-1">
                <code>trg_prevent_double_booking</code>, <code>trg_admission_bed_occupied</code>,{' '}
                <code>trg_discharge_bed_available</code>, <code>trg_payment_update_bill</code>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-medical-50/60 border border-medical-100 flex items-center gap-2 text-medical-800">
              <Shield className="w-4 h-4 shrink-0" />
              <span>All queries use parameterized SQL, bcrypt hashes, and ACID transactions.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Admin User Management */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <UserCog className="w-5 h-5 text-medical-600" />
              <div>
                <h3 className="text-base font-bold text-slate-900">System Users & Access Control</h3>
                <p className="text-xs text-slate-500">Manage Administrator and Staff login accounts</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUserModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-medical-600 hover:bg-medical-700 text-white text-xs font-semibold rounded-xl"
            >
              <Plus className="w-4 h-4" /> New User
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-5 py-3">Full Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Last Login</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td className="px-5 py-3 font-semibold text-medical-700">@{u.username}</td>
                    <td className="px-5 py-3 font-medium text-slate-900">{u.full_name}</td>
                    <td className="px-5 py-3 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={u.role} />
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDate(u.last_login)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={u.is_active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      {u.user_id !== user.user_id && (
                        <button
                          type="button"
                          onClick={() => handleToggleUser(u)}
                          className="text-xs font-semibold text-medical-600 hover:underline"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={userModalOpen} onClose={() => setUserModalOpen(false)} title="Create System User" size="md">
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
            <input
              required
              type="text"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              required
              type="text"
              value={newUser.full_name}
              onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              required
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="Staff">Staff</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setUserModalOpen(false)} className="px-4 py-2 text-sm bg-slate-100 rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={creatingUser} className="px-5 py-2 text-sm font-semibold text-white bg-medical-600 rounded-xl">
              {creatingUser ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
