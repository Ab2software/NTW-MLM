import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, User, ShieldCheck, Wallet, Briefcase, ArrowDownToLine, QrCode } from 'lucide-react';
import api from '../../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminUserDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [previewImg, setPreviewImg] = useState('');
  const [rejectingId, setRejectingId] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [msg, setMsg] = useState('');

  const loadUser = () => {
    api
      .get(`/admin/users/${id}`)
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadUser();
  }, [id]);

  const handleKycReview = async (docId, status) => {
    setMsg('');
    if (status === 'REJECTED' && !rejectReason.trim()) {
      return;
    }
    await api.patch(`/admin/kyc/${docId}`, {
      status,
      rejectionReason: status === 'REJECTED' ? rejectReason.trim() : '',
    });
    setRejectingId('');
    setRejectReason('');
    setMsg(`KYC ${status.toLowerCase()} successfully.`);
    loadUser();
  };

  if (loading) return <div className="text-sm text-neutral-400">Loading user details...</div>;
  if (!data?.user) return <div className="text-sm text-rose-400">User not found.</div>;

  const { user, profile, kycDocuments, investments, deposits, withdrawals } = data;
  const w = user.wallet || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 text-xs font-semibold text-yellow-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Users
        </Link>
        <span
          className={`px-3 py-1 rounded-full text-xs font-bold ${
            user.status === 'ACTIVE'
              ? 'bg-emerald-500/150/20 text-emerald-400'
              : user.status === 'TEMPORARY_BLOCKED'
              ? 'bg-amber-500/150/20 text-amber-400'
              : 'bg-rose-500/150/20 text-rose-400'
          }`}
        >
          {user.status}
        </span>
      </div>

      {/* User Profile Card */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-yellow-400/15 text-yellow-400 flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">{user.name}</h1>
            <p className="text-xs text-neutral-400">{user.email}</p>
            <p className="text-xs text-neutral-400 mt-1">Phone: {user.phone}</p>
            <p className="text-[11px] text-neutral-500 mt-1">
              Joined: {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="text-xs space-y-1.5 text-neutral-300">
          <p className="font-bold text-yellow-400 uppercase tracking-wider text-[11px]">Profile & Nominee</p>
          <p>Address: {profile?.address || '—'} {profile?.city || ''} {profile?.state || ''}</p>
          <p>DOB: {profile?.dateOfBirth || '—'}</p>
          <p>Nominee: {profile?.nomineeName || '—'} ({profile?.nomineeRelation || '—'})</p>
        </div>

        <div className="text-xs space-y-1.5 text-neutral-300">
          <p className="font-bold text-yellow-400 uppercase tracking-wider text-[11px] flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> KYC & Compliance
          </p>
          <p>KYC Status: <strong className="text-white">{user.kycStatus}</strong></p>
          <p>OTP Verified: <strong className="text-white">{user.isOtpVerified ? 'Yes' : 'No'}</strong></p>
          {user.blockReason && <p className="text-rose-400">Block Reason: {user.blockReason}</p>}
        </div>
      </div>

      {/* 6 Wallet Balances */}
      <div>
        <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-yellow-400" /> Wallet Balances
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Deposit Balance', val: w.depositBalance },
            { label: 'Invested Balance', val: w.investedBalance },
            { label: 'Current Valuation', val: w.currentValuation },
            { label: 'Realized P&L', val: w.realizedProfitLoss },
            { label: 'Avail. Withdrawal', val: w.availableWithdrawalBalance },
            { label: 'Pending Withdrawal', val: w.pendingWithdrawalBalance },
          ].map((b) => (
            <div key={b.label} className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
              <p className="text-[11px] text-neutral-400">{b.label}</p>
              <p className="text-base font-bold text-white mt-1">{fmt(b.val)}</p>
            </div>
          ))}
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/150/15 text-emerald-400 text-xs font-semibold">{msg}</div>}

      {/* KYC Documents */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-5">
        <h2 className="text-sm font-bold text-white mb-3">KYC Documents ({kycDocuments.length})</h2>
        {kycDocuments.length === 0 ? (
          <p className="text-xs text-neutral-500">No KYC documents submitted.</p>
        ) : (
          <div className="space-y-3">
            {kycDocuments.map((d) => (
              <div key={d._id} className="p-3.5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-white">{d.documentType}</span> — {d.documentNumberMasked}
                    <span className="ml-3 px-2 py-0.5 rounded-full bg-yellow-400/15 text-yellow-300 font-semibold">
                      {d.status}
                    </span>
                    {d.rejectionReason && (
                      <p className="text-rose-400 mt-1">Rejection Reason: {d.rejectionReason}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewImg(d.frontImageUrl)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 text-yellow-400 font-semibold hover:bg-neutral-700"
                    >
                      View Image
                    </button>
                    {d.status !== 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => handleKycReview(d._id, 'APPROVED')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-500/150"
                      >
                        Approve
                      </button>
                    )}
                    {d.status !== 'REJECTED' && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(rejectingId === d._id ? '' : d._id);
                          setRejectReason('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-500/150/150"
                      >
                        Reject
                      </button>
                    )}
                  </div>
                </div>

                {rejectingId === d._id && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-neutral-800">
                    <input
                      type="text"
                      placeholder="Enter KYC rejection reason..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-neutral-700 text-xs"
                    />
                    <button
                      type="button"
                      disabled={!rejectReason.trim()}
                      onClick={() => handleKycReview(d._id, 'REJECTED')}
                      className="px-4 py-2 rounded-lg bg-rose-600 text-white font-semibold disabled:opacity-50"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Investment History */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-neutral-800 font-bold text-sm text-white flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-yellow-400" /> Investment History ({investments.length})
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-950 text-neutral-400 uppercase">
            <tr>
              <th className="px-5 py-3">Plan</th>
              <th className="px-5 py-3">Principal</th>
              <th className="px-5 py-3">Valuation</th>
              <th className="px-5 py-3">Maturity</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {investments.map((inv) => (
              <tr key={inv._id}>
                <td className="px-5 py-3 font-semibold text-white">{inv.planId?.name}</td>
                <td className="px-5 py-3">{fmt(inv.netInvestedAmount)}</td>
                <td className="px-5 py-3 font-bold text-yellow-400">{fmt(inv.currentValuation)}</td>
                <td className="px-5 py-3 text-neutral-400">{new Date(inv.maturityDate).toLocaleDateString()}</td>
                <td className="px-5 py-3">{inv.status}</td>
              </tr>
            ))}
            {investments.length === 0 && (
              <tr><td colSpan="5" className="px-5 py-5 text-center text-neutral-500">No investments yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Deposits & Withdrawals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-neutral-800 font-bold text-sm text-white flex items-center gap-2">
            <QrCode className="w-4 h-4 text-yellow-400" /> Deposits ({deposits.length})
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-400 uppercase">
              <tr>
                <th className="px-4 py-2.5">UTR</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {deposits.map((d) => (
                <tr key={d._id}>
                  <td className="px-4 py-2.5 font-mono">{d.paymentReference}</td>
                  <td className="px-4 py-2.5 font-bold">{fmt(d.amount)}</td>
                  <td className="px-4 py-2.5">{d.status}</td>
                </tr>
              ))}
              {deposits.length === 0 && (
                <tr><td colSpan="3" className="px-4 py-4 text-center text-neutral-500">No deposits.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-neutral-800 font-bold text-sm text-white flex items-center gap-2">
            <ArrowDownToLine className="w-4 h-4 text-yellow-400" /> Withdrawals ({withdrawals.length})
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-950 text-neutral-400 uppercase">
              <tr>
                <th className="px-4 py-2.5">Bank</th>
                <th className="px-4 py-2.5">Amount</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {withdrawals.map((wd) => (
                <tr key={wd._id}>
                  <td className="px-4 py-2.5">{wd.bankAccountId?.bankName} ({wd.bankAccountId?.accountNumberMasked})</td>
                  <td className="px-4 py-2.5 font-bold">{fmt(wd.amount)}</td>
                  <td className="px-4 py-2.5">{wd.status}</td>
                </tr>
              ))}
              {withdrawals.length === 0 && (
                <tr><td colSpan="3" className="px-4 py-4 text-center text-neutral-500">No withdrawals.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewImg && (
        <div
          onClick={() => setPreviewImg('')}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <img src={previewImg} alt="KYC" className="max-h-[85vh] max-w-full rounded-2xl bg-neutral-900 p-2" />
        </div>
      )}
    </div>
  );
}
