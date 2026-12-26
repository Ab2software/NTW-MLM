import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      login(data.token, data.user);
      navigate(data.user.role === 'ADMIN' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 p-4">
      <div className="w-full max-w-md bg-neutral-900 rounded-3xl shadow-xl border border-neutral-800 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-neutral-950 border border-yellow-400/40 flex items-center justify-center text-yellow-400 font-bold text-lg">
            W
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Sign in to WealthVault</h1>
            <p className="text-xs text-neutral-400">Secure Investment Management Platform</p>
          </div>
        </div>

        {error && <div className="mb-4 p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm"
              placeholder="investor@wealthvault.in"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 font-semibold text-sm hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-neutral-800 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setEmail('investor@wealthvault.in');
              setPassword('Investor@123');
            }}
            className="flex-1 py-2 rounded-xl bg-yellow-400/10 text-yellow-300 text-xs font-semibold hover:bg-yellow-400/20"
          >
            Demo Investor
          </button>
          <button
            type="button"
            onClick={() => {
              setEmail('admin@wealthvault.in');
              setPassword('Admin@123');
            }}
            className="flex-1 py-2 rounded-xl bg-neutral-800 text-yellow-300 text-xs font-semibold hover:bg-blue-100"
          >
            Demo Admin
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-neutral-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-yellow-600 hover:underline">
            Register now
          </Link>
        </p>
      </div>
    </div>
  );
}
