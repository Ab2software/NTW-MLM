import React, { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import api from '../../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState([]);
  const [previewImg, setPreviewImg] = useState('');
  const [qrForm, setQrForm] = useState({
    upiId: 'wealthvault@upi',
    payeeName: 'WealthVault Financial Services',
    qrImageUrl:
      'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=upi://pay?pa=wealthvault@upi%26pn=WealthVault',
    instructions: 'Scan the QR code, pay via UPI, and enter your UTR number below.',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const [dRes, cRes] = await Promise.all([api.get('/admin/deposits'), api.get('/admin/payment-config')]);
    setDeposits(dRes.data.deposits || []);
    if (cRes.data.config) {
      setQrForm({
        upiId: cRes.data.config.upiId,
        payeeName: cRes.data.config.payeeName,
        qrImageUrl: cRes.data.config.qrImageUrl,
        instructions: cRes.data.config.instructions || '',
      });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleQrFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setQrForm((prev) => ({ ...prev, qrImageUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const saveQrConfig = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.put('/admin/payment-config', qrForm);
      setMsg('Payment QR Code updated! Users will see this QR on their Wallet page.');
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to update QR config');
    }
  };

  const verifyDeposit = async (id, status) => {
    setMsg('');
    setErr('');
    const rejectionReason = status === 'REJECTED' ? window.prompt('Rejection reason:') || 'UTR not matched' : '';
    try {
      await api.patch(`/admin/deposits/${id}`, { status, rejectionReason });
      setMsg(`Deposit ${status}`);
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Action failed');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">QR Payment Setup & Deposit Verification</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{err}</div>}

      {/* Admin QR Config */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <QrCode className="w-5 h-5 text-yellow-600" /> Configure Receiving QR Code
          </h2>
          <form onSubmit={saveQrConfig} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="UPI ID (e.g. business@okicici)"
                value={qrForm.upiId}
                onChange={(e) => setQrForm({ ...qrForm, upiId: e.target.value })}
                className="px-4 py-2 rounded-xl border border-neutral-800 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Payee / Business Name"
                value={qrForm.payeeName}
                onChange={(e) => setQrForm({ ...qrForm, payeeName: e.target.value })}
                className="px-4 py-2 rounded-xl border border-neutral-800 text-sm"
              />
            </div>
            <input
              type="text"
              required
              placeholder="QR Code Image URL (or upload below)"
              value={qrForm.qrImageUrl}
              onChange={(e) => setQrForm({ ...qrForm, qrImageUrl: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <div>
              <label className="block text-xs font-semibold text-neutral-400 mb-1">Or Upload QR Image</label>
              <input type="file" accept="image/*" onChange={handleQrFile} className="text-xs" />
            </div>
            <input
              type="text"
              placeholder="Payment Instructions"
              value={qrForm.instructions}
              onChange={(e) => setQrForm({ ...qrForm, instructions: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold"
            >
              Save QR Code
            </button>
          </form>
        </div>

        <div className="flex flex-col items-center justify-center bg-neutral-950 rounded-2xl p-4 border border-neutral-800">
          <p className="text-xs font-semibold text-neutral-400 mb-2">Live Preview for Users</p>
          {qrForm.qrImageUrl && (
            <img src={qrForm.qrImageUrl} alt="QR Preview" className="w-40 h-40 object-contain rounded-xl bg-neutral-900 p-2 border" />
          )}
          <p className="mt-2 text-xs font-bold text-neutral-100">{qrForm.upiId}</p>
        </div>
      </div>

      {/* Deposits Verification Table */}
      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Deposit Requests & History</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">UTR / Reference</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {deposits.map((d) => (
              <tr key={d._id}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{d.userId?.name}</p>
                  <p className="text-xs text-neutral-400">{d.userId?.email}</p>
                </td>
                <td className="px-5 py-3 font-bold">{fmt(d.amount)}</td>
                <td className="px-5 py-3 font-mono text-xs">
                  {d.paymentReference}
                  {d.screenshotUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewImg(d.screenshotUrl)}
                      className="ml-2 text-neutral-800 underline font-sans font-semibold"
                    >
                      View Proof
                    </button>
                  )}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      d.status === 'VERIFIED'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : d.status === 'REJECTED'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td className="px-5 py-3 flex gap-2">
                  {d.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => verifyDeposit(d._id, 'VERIFIED')}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Verify & Credit
                      </button>
                      <button
                        onClick={() => verifyDeposit(d._id, 'REJECTED')}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {deposits.length === 0 && (
              <tr>
                <td colSpan="5" className="px-5 py-6 text-center text-neutral-500">
                  No deposits yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {previewImg && (
        <div
          onClick={() => setPreviewImg('')}
          className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4"
        >
          <img src={previewImg} alt="Payment Proof" className="max-h-[85vh] max-w-full rounded-2xl bg-neutral-900 p-2" />
        </div>
      )}
    </div>
  );
}
