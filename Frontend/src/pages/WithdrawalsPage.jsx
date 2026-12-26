import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Landmark } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function WithdrawalsPage() {
  const { user, refreshMe } = useAuth();
  const [banks, setBanks] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [bankForm, setBankForm] = useState({ accountHolderName: '', bankName: '', accountNumber: '', ifscCode: '' });
  const [wdrForm, setWdrForm] = useState({ bankAccountId: '', amount: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const [bRes, wRes] = await Promise.all([api.get('/withdrawals/banks'), api.get('/withdrawals')]);
    const list = bRes.data.banks || [];
    setBanks(list);
    if (list.length > 0 && !wdrForm.bankAccountId) {
      setWdrForm((prev) => ({ ...prev, bankAccountId: list[0]._id }));
    }
    setWithdrawals(wRes.data.withdrawals || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddBank = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/withdrawals/banks', bankForm);
      setBankForm({ accountHolderName: '', bankName: '', accountNumber: '', ifscCode: '' });
      setMsg('Bank account added.');
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to add bank');
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api.post('/withdrawals', {
        bankAccountId: wdrForm.bankAccountId,
        amount: Number(wdrForm.amount),
      });
      setWdrForm((prev) => ({ ...prev, amount: '' }));
      setMsg('Withdrawal request submitted for processing.');
      await load();
      await refreshMe();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Withdrawal failed');
    }
  };

  const kycApproved = user?.kycStatus === 'APPROVED';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Withdrawals & Bank Accounts</h1>
        <p className="text-sm text-neutral-400">
          Available Withdrawal Balance: <span className="font-bold text-white">{fmt(user?.wallet?.availableWithdrawalBalance)}</span>
        </p>
      </div>

      {!kycApproved && (
        <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-amber-300 text-sm">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              <strong>KYC Required for Withdrawals:</strong> Your current KYC status is{' '}
              <span className="font-semibold">{user?.kycStatus}</span>. Complete KYC verification to unlock withdrawals.
            </span>
          </div>
          <Link
            to="/kyc"
            className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold whitespace-nowrap hover:bg-amber-700"
          >
            Complete KYC
          </Link>
        </div>
      )}

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm">
          <h2 className="font-bold text-white mb-4 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-yellow-600" /> Add Bank Account
          </h2>
          <form onSubmit={handleAddBank} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Account Holder Name"
              value={bankForm.accountHolderName}
              onChange={(e) => setBankForm({ ...bankForm, accountHolderName: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Bank Name (e.g. HDFC Bank)"
              value={bankForm.bankName}
              onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Account Number"
                value={bankForm.accountNumber}
                onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
              />
              <input
                type="text"
                required
                placeholder="IFSC Code"
                value={bankForm.ifscCode}
                onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm uppercase"
              />
            </div>
            <button type="submit" className="px-5 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold">
              Save Bank Account
            </button>
          </form>
        </div>

        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm">
          <h2 className="font-bold text-white mb-4">Request Withdrawal</h2>
          <form onSubmit={handleWithdraw} className="space-y-3">
            <select
              required
              value={wdrForm.bankAccountId}
              onChange={(e) => setWdrForm({ ...wdrForm, bankAccountId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm bg-neutral-900"
            >
              <option value="">Select Bank Account</option>
              {banks.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.bankName} — {b.accountNumberMasked} ({b.ifscCode})
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              required
              placeholder="Withdrawal Amount (₹)"
              value={wdrForm.amount}
              onChange={(e) => setWdrForm({ ...wdrForm, amount: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <button
              type="submit"
              disabled={!kycApproved || banks.length === 0}
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold disabled:opacity-50"
            >
              {kycApproved ? 'Submit Withdrawal Request' : 'KYC Verification Required'}
            </button>
          </form>
        </div>
      </div>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Withdrawal History</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Bank</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Reference / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {withdrawals.map((w) => (
              <tr key={w._id}>
                <td className="px-5 py-3 text-xs text-neutral-400">{new Date(w.createdAt).toLocaleString()}</td>
                <td className="px-5 py-3">
                  {w.bankAccountId?.bankName} ({w.bankAccountId?.accountNumberMasked})
                </td>
                <td className="px-5 py-3 font-bold">{fmt(w.amount)}</td>
                <td className="px-5 py-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                    {w.status}
                  </span>
                </td>
                <td className="px-5 py-3 text-xs text-neutral-400">{w.payoutReference || w.rejectionReason || '—'}</td>
              </tr>
            ))}
            {withdrawals.length === 0 && (
              <tr>
                <td colSpan="5" className="px-5 py-6 text-center text-neutral-500">
                  No withdrawal requests yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
