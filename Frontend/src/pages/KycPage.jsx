import React, { useEffect, useState } from 'react';
import { ShieldCheck, ImagePlus, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function KycPage() {
  const { refreshMe } = useAuth();
  const [kycStatus, setKycStatus] = useState('NOT_SUBMITTED');
  const [documents, setDocuments] = useState([]);
  const [form, setForm] = useState({ documentType: 'PAN', documentNumber: '', frontImageUrl: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const { data } = await api.get('/kyc/status');
    setKycStatus(data.kycStatus);
    setDocuments(data.documents || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDocFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, frontImageUrl: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (!form.frontImageUrl) {
      setErr('Please attach your KYC document image.');
      return;
    }
    try {
      await api.post('/kyc/submit', form);
      setMsg('KYC submitted! An admin will review and approve it.');
      setForm({ documentType: 'PAN', documentNumber: '', frontImageUrl: '' });
      await load();
      await refreshMe();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Submission failed');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">KYC Verification</h1>
        <p className="text-sm text-neutral-400">
          Required before submitting withdrawal requests. Current status:{' '}
          <span className="font-bold text-yellow-300">{kycStatus}</span>
        </p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{err}</div>}

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm">
        <h2 className="font-bold text-white mb-4 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-yellow-600" /> Submit Identity Document
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <select
            value={form.documentType}
            onChange={(e) => setForm({ ...form, documentType: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm bg-neutral-900"
          >
            <option value="PAN">PAN Card</option>
            <option value="AADHAAR">Aadhaar Card</option>
            <option value="PASSPORT">Passport</option>
          </select>
          <input
            type="text"
            required
            placeholder="Document Number (e.g. ABCDE1234F)"
            value={form.documentNumber}
            onChange={(e) => setForm({ ...form, documentNumber: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
          />
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Attach Document Image</label>
            <label className="flex items-center justify-center gap-2 w-full px-4 py-3.5 rounded-2xl border border-dashed border-yellow-400 bg-yellow-400/10 text-yellow-300 text-xs font-semibold cursor-pointer hover:bg-yellow-400/10 transition-colors">
              <ImagePlus className="w-4 h-4" />
              <span>{form.frontImageUrl ? 'Change Document Image' : 'Upload PAN / Aadhaar / Passport Image'}</span>
              <input type="file" accept="image/*" onChange={handleDocFile} className="hidden" />
            </label>
            {form.frontImageUrl && (
              <div className="mt-3 relative inline-block">
                <img
                  src={form.frontImageUrl}
                  alt="KYC Document"
                  className="h-28 w-auto rounded-xl border border-neutral-800 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, frontImageUrl: '' }))}
                  className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold"
          >
            Submit KYC
          </button>
        </form>
      </div>

      {documents.length > 0 && (
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-white text-sm">Submitted Documents</h3>
          {documents.map((d) => (
            <div key={d._id} className="p-3 rounded-xl bg-neutral-950 flex items-center justify-between text-xs">
              <div>
                <p className="font-semibold text-neutral-100">
                  {d.documentType} — {d.documentNumberMasked}
                </p>
                {d.rejectionReason && <p className="text-rose-600 mt-0.5">Reason: {d.rejectionReason}</p>}
              </div>
              <span className="px-2.5 py-1 rounded-full font-semibold bg-yellow-400/20 text-yellow-300">{d.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
