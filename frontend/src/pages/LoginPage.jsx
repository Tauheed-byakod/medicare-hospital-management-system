import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your username/email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid login credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 via-white to-tealcare-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-3xl shadow-soft border border-slate-200/80 overflow-hidden">
        {/* Left Branding Panel */}
        <div className="bg-gradient-to-br from-medical-700 via-medical-600 to-tealcare-600 text-white p-8 md:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur-xs mb-8">
              <Activity className="w-6 h-6" />
              <span className="font-bold tracking-tight text-lg">MediCare HMS</span>
            </div>

            <h1 className="text-3xl font-bold leading-tight">
              Centralized Hospital Operations Platform
            </h1>
            <p className="text-medical-100 text-sm mt-4 leading-relaxed">
              Manage patient admissions, doctor schedules, electronic medical records, pharmacy prescriptions, bed occupancy, and billing from one unified relational MySQL system.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <div className="flex items-center gap-3 text-xs text-medical-50 bg-white/10 rounded-xl p-3">
              <ShieldCheck className="w-5 h-5 shrink-0 text-tealcare-100" />
              <span>Role-based access control for Administrators and Hospital Staff with bcrypt password security.</span>
            </div>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-8 md:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your hospital staff or administrator credentials.
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter username or email"
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-medical-500 focus:ring-2 focus:ring-medical-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-medical-500 focus:ring-2 focus:ring-medical-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-medical-600 hover:bg-medical-700 text-white font-semibold text-sm rounded-xl shadow-sm transition-all disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-500 text-center">
            Demo Administrator and Staff credentials are documented in <span className="font-semibold text-slate-700">README.md</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
