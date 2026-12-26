import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [kycDocs, setKycDocs] = useState([]);
  const [previewImg, setPreviewImg] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [uRes, kRes] = await Promise.all([api.get('/admin/users'), api.get('/admin/kyc')]);
    setUsers(uRes.data.users || []);
    setKycDocs(kRes.data.documents || []);
  };

  useEffect(() => {
    load();
  }, []);

  const setUserBlockStatus = async (id, status) => {
    let blockReason = '';
    let durationDays = 0;
    if (status === 'TEMPORARY_BLOCKED') {
      blockReason = window.prompt('Temporary block reason:') || 'Temporary compliance hold';
      durationDays = Number(window.prompt('Block duration in days (0 for indefinite):', '7') || 0);
    } else if (status === 'PERMANENT_BLOCKED') {
      blockReason = window.prompt('Permanent block reason:') || 'Policy violation';
    }
    await api.patch(`/admin/users/${id}/status`, { status, blockReason, durationDays });
    setMsg(`User status updated to ${status}`);
    load();
  };

  const reviewKyc = async (id, status) => {
    const rejectionReason = status === 'REJECTED' ? window.prompt('Rejection reason:') || 'Invalid document' : '';
    await api.patch(`/admin/kyc/${id}`, { status, rejectionReason });
    setMsg(`KYC ${status}`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">User & KYC Management</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">KYC Verification Queue</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Document</th>
              <th className="px-5 py-3">Link</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {kycDocs.map((d) => (
              <tr key={d._id}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{d.userId?.name}</p>
                  <p className="text-xs text-neutral-400">{d.userId?.email}</p>
                </td>
                <td className="px-5 py-3 text-xs">
                  {d.documentType} ({d.documentNumberMasked})
                </td>
                <td className="px-5 py-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewImg(d.frontImageUrl)}
                    className="text-neutral-800 underline font-semibold"
                  >
                    View Doc
                  </button>
                </td>
                <td className="px-5 py-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                    {d.status}
                  </span>
                </td>
                <td className="px-5 py-3 flex gap-2">
                  {d.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => reviewKyc(d._id, 'APPROVED')}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reviewKyc(d._id, 'REJECTED')}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {kycDocs.length === 0 && (
              <tr>
                <td colSpan="5" className="px-5 py-6 text-center text-neutral-500">
                  No KYC submissions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">
          Registered Users (Temporary & Permanent Block Controls)
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Email</th>
              <th className="px-5 py-3">KYC</th>
              <th className="px-5 py-3">Deposit</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Block / Unblock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {users.map((u) => (
              <tr key={u._id}>
                <td className="px-5 py-3 font-semibold">{u.name}</td>
                <td className="px-5 py-3 text-xs text-neutral-400">{u.email}</td>
                <td className="px-5 py-3 text-xs font-semibold">{u.kycStatus}</td>
                <td className="px-5 py-3">₹{(u.wallet?.depositBalance || 0).toLocaleString('en-IN')}</td>
                <td className="px-5 py-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      u.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : u.status === 'TEMPORARY_BLOCKED'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {u.status}
                  </span>
                  {u.blockReason && <p className="text-[10px] text-neutral-500 mt-0.5">{u.blockReason}</p>}
                </td>
                <td className="px-5 py-3 flex flex-wrap gap-1.5">
                  <Link
                    to={`/admin/users/${u._id}`}
                    className="px-2.5 py-1 rounded-lg bg-yellow-400 text-neutral-950 text-xs font-semibold hover:bg-yellow-300"
                  >
                    Details
                  </Link>
                  {u.status !== 'ACTIVE' && (
                    <button
                      onClick={() => setUserBlockStatus(u._id, 'ACTIVE')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Unblock
                    </button>
                  )}
                  {u.status !== 'TEMPORARY_BLOCKED' && (
                    <button
                      onClick={() => setUserBlockStatus(u._id, 'TEMPORARY_BLOCKED')}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/150 text-white text-xs font-semibold"
                    >
                      Temp Block
                    </button>
                  )}
                  {u.status !== 'PERMANENT_BLOCKED' && (
                    <button
                      onClick={() => setUserBlockStatus(u._id, 'PERMANENT_BLOCKED')}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                    >
                      Perm Block
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {previewImg && (
        <div
          onClick={() => setPreviewImg('')}
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
        >
          <img src={previewImg} alt="KYC Document" className="max-h-[85vh] max-w-full rounded-2xl bg-neutral-900 p-2" />
        </div>
      )}
    </div>
  );
}
