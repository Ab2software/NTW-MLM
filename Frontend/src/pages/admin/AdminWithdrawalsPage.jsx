import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import api from '../../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminWithdrawalsPage() {
  const [withdrawals, setWithdrawals] = useState([]);
  const [msg, setMsg] = useState('');

  const load = () => api.get('/admin/withdrawals').then((res) => setWithdrawals(res.data.withdrawals || []));

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, status) => {
    const rejectionReason = status === 'REJECTED' ? window.prompt('Rejection reason:') || 'Verification issue' : '';
    const payoutReference = status === 'PROCESSED' ? window.prompt('UTR / Bank Reference (optional):') || '' : '';
    await api.patch(`/admin/withdrawals/${id}`, { status, rejectionReason, payoutReference });
    setMsg(`Withdrawal ${status}`);
    load();
  };

  const exportCsv = async () => {
    const res = await api.get('/admin/withdrawals/export', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payout-report.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Withdrawal & Payout Management</h1>
        <button
          onClick={exportCsv}
          className="px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-xs font-semibold flex items-center gap-2 hover:bg-neutral-950"
        >
          <Download className="w-4 h-4" /> Export Payout CSV
        </button>
      </div>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Bank</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {withdrawals.map((w) => (
              <tr key={w._id}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{w.userId?.name}</p>
                  <p className="text-xs text-neutral-400">KYC: {w.userId?.kycStatus}</p>
                </td>
                <td className="px-5 py-3 text-xs">
                  {w.bankAccountId?.bankName} • {w.bankAccountId?.accountNumberMasked} ({w.bankAccountId?.ifscCode})
                </td>
                <td className="px-5 py-3 font-bold">{fmt(w.amount)}</td>
                <td className="px-5 py-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                    {w.status}
                  </span>
                </td>
                <td className="px-5 py-3 flex gap-2">
                  {w.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => updateStatus(w._id, 'APPROVED')}
                        className="px-3 py-1 rounded-lg bg-neutral-900 text-white text-xs font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => updateStatus(w._id, 'REJECTED')}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {(w.status === 'PENDING' || w.status === 'APPROVED') && (
                    <button
                      onClick={() => updateStatus(w._id, 'PROCESSED')}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Mark Paid
                    </button>
                  )}
                </td>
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
