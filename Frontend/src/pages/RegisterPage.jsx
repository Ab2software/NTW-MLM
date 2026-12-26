import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const [step, setStep] = useState('REGISTER');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', form);
      setDevOtp(data.devOtp || '');
      setStep('OTP');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { email: form.email, otp });
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 p-4">
      <div className="w-full max-w-md bg-neutral-900 rounded-3xl shadow-xl border border-neutral-800 p-8">
        <h1 className="text-xl font-bold text-white mb-1">
          {step === 'REGISTER' ? 'Create Investor Account' : 'Verify Your OTP'}
        </h1>
        <p className="text-xs text-neutral-400 mb-6">
          {step === 'REGISTER'
            ? 'Deposit & invest immediately. KYC is only required at withdrawal.'
            : `Enter the 6-digit OTP sent to ${form.email}`}
        </p>

        {error && <div className="mb-4 p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{error}</div>}
        {devOtp && step === 'OTP' && (
          <div className="mb-4 p-3 rounded-xl bg-neutral-800 text-yellow-300 text-xs">
            Development OTP: <span className="font-bold">{devOtp}</span>
          </div>
        )}

        {step === 'REGISTER' ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="email"
              required
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="tel"
              required
              placeholder="Phone Number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 font-semibold text-sm"
            >
              {loading ? 'Creating Account...' : 'Register & Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <input
              type="text"
              required
              placeholder="6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm tracking-widest text-center font-bold"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 font-semibold text-sm"
            >
              {loading ? 'Verifying...' : 'Verify OTP & Continue'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-neutral-400">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-yellow-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
