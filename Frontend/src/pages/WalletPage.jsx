import React, { useEffect, useState } from 'react';
import { QrCode, ArrowUpRight, ArrowDownLeft, Copy, Check, ImagePlus, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function WalletPage() {
  const [summary, setSummary] = useState(null);
  const [qrConfig, setQrConfig] = useState(null);
  const [txns, setTxns] = useState({ deposits: [], withdrawals: [], ledger: [] });
  const [tab, setTab] = useState('DEPOSITS');
  const [amount, setAmount] = useState('5000');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const { refreshMe } = useAuth();

  const load = async () => {
    const [sumRes, cfgRes, txnRes] = await Promise.all([
      api.get('/wallet/summary'),
      api.get('/wallet/payment-config'),
      api.get('/wallet/transactions'),
    ]);
    setSummary(sumRes.data);
    setQrConfig(cfgRes.data.config);
    setTxns(txnRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const copyUpi = () => {
    if (!qrConfig?.upiId) return;
    navigator.clipboard.writeText(qrConfig.upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScreenshotFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setScreenshotUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleDeposit = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setLoading(true);
    try {
      const { data } = await api.post('/wallet/deposit', {
        amount: Number(amount),
        utrNumber,
        screenshotUrl,
        paymentGateway: 'UPI_QR',
      });
      setMsg(data.message);
      setUtrNumber('');
      setScreenshotUrl('');
      await load();
      await refreshMe();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Deposit submission failed');
    } finally {
      setLoading(false);
    }
  };

  const w = summary?.wallet || {};

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white">Wallet & QR Deposits</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Scan the official QR code, pay via any UPI app, and submit your UTR number to credit your wallet (no KYC required).
        </p>
      </div>

      {/* 6 Segregated Balances */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Deposit Balance', val: w.depositBalance, accent: 'border-yellow-400/40 bg-yellow-400/10' },
          { label: 'Invested Balance', val: w.investedBalance, accent: 'border-blue-200 bg-neutral-800/70' },
          { label: 'Current Valuation', val: w.currentValuation, accent: 'border-neutral-800 bg-neutral-900' },
          { label: 'Realized P&L', val: w.realizedProfitLoss, accent: 'border-neutral-800 bg-neutral-900' },
          { label: 'Avail. Withdrawal', val: w.availableWithdrawalBalance, accent: 'border-emerald-500/30 bg-emerald-500/150/10' },
          { label: 'Pending Withdrawal', val: w.pendingWithdrawalBalance, accent: 'border-amber-500/30 bg-amber-500/150/10' },
        ].map((item) => (
          <div key={item.label} className={`rounded-3xl border p-4 shadow-sm ${item.accent}`}>
            <p className="text-[11px] font-semibold text-neutral-400">{item.label}</p>
            <p className="text-lg font-extrabold text-white mt-2">{fmt(item.val)}</p>
          </div>
        ))}
      </div>

      {/* QR Code Payment + Verification Submission */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/10 text-yellow-300 text-xs font-semibold mb-4">
            <QrCode className="w-4 h-4" /> Official Payment QR Code
          </div>
          {qrConfig?.qrImageUrl ? (
            <img
              src={qrConfig.qrImageUrl}
              alt="Payment QR Code"
              className="w-52 h-52 object-contain rounded-2xl border border-neutral-800 p-2 bg-neutral-900 shadow-sm"
            />
          ) : (
            <div className="w-52 h-52 rounded-2xl bg-neutral-800 flex items-center justify-center text-xs text-neutral-500">
              Loading QR...
            </div>
          )}
          <p className="mt-4 text-sm font-bold text-white">{qrConfig?.payeeName}</p>
          <div className="mt-2 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-800 text-xs font-mono text-neutral-200">
            <span>{qrConfig?.upiId}</span>
            <button type="button" onClick={copyUpi} className="text-yellow-600 hover:text-yellow-300">
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="mt-3 text-xs text-neutral-400 max-w-sm">{qrConfig?.instructions}</p>
        </div>

        <div className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-white mb-1">Verify Your Payment</h2>
          <p className="text-xs text-neutral-400 mb-4">
            After paying via QR, enter the exact amount and UTR / Reference number.
          </p>

          {msg && <div className="mb-3 p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 text-xs font-medium">{msg}</div>}
          {err && <div className="mb-3 p-3 rounded-2xl bg-rose-500/15 text-rose-400 text-xs font-medium">{err}</div>}

          <div className="flex flex-wrap gap-2 mb-4">
            {[1000, 5000, 10000, 50000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="px-3 py-1.5 rounded-full bg-yellow-400/10 text-yellow-300 text-xs font-semibold hover:bg-yellow-400/20"
              >
                +₹{preset.toLocaleString('en-IN')}
              </button>
            ))}
          </div>

          <form onSubmit={handleDeposit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Paid Amount (₹)</label>
              <input
                type="number"
                min="100"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-neutral-800 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">UTR / Transaction Reference Number</label>
              <input
                type="text"
                required
                placeholder="e.g. 436123456789"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">
                Attach Payment Screenshot (Optional)
              </label>
              <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-2xl border border-dashed border-yellow-400 bg-yellow-400/10 text-yellow-300 text-xs font-semibold cursor-pointer hover:bg-yellow-400/10 transition-colors">
                <ImagePlus className="w-4 h-4" />
                <span>{screenshotUrl ? 'Change Attached Screenshot' : 'Choose Screenshot Image'}</span>
                <input type="file" accept="image/*" onChange={handleScreenshotFile} className="hidden" />
              </label>
              {screenshotUrl && (
                <div className="mt-2 relative inline-block">
                  <img
                    src={screenshotUrl}
                    alt="Payment proof"
                    className="h-24 w-auto rounded-xl border border-neutral-800 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setScreenshotUrl('')}
                    className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white shadow"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold shadow-md shadow-yellow-500/20"
            >
              {loading ? 'Submitting...' : 'Submit Payment for Verification'}
            </button>
          </form>
        </div>
      </div>

      {/* Clean Tabbed Transaction History */}
      <div className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-base font-bold text-white">Transaction History</h2>
          <div className="flex gap-2 bg-neutral-800 p-1 rounded-2xl w-fit">
            {[
              { id: 'DEPOSITS', label: 'Deposits' },
              { id: 'WITHDRAWALS', label: 'Withdrawals' },
              { id: 'LEDGER', label: 'Ledger' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  tab === t.id ? 'bg-neutral-900 text-yellow-300 shadow-sm' : 'text-neutral-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'DEPOSITS' && (
          <div className="divide-y divide-neutral-800">
            {txns.deposits.map((d) => (
              <div key={d._id} className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">QR Deposit • UTR: {d.paymentReference}</p>
                  <p className="text-[11px] text-neutral-500">
                    {new Date(d.createdAt).toLocaleString()}
                    {d.rejectionReason ? ` • Reason: ${d.rejectionReason}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-white">{fmt(d.amount)}</p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      d.status === 'VERIFIED'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : d.status === 'REJECTED'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {d.status}
                  </span>
                </div>
              </div>
            ))}
            {txns.deposits.length === 0 && <p className="py-6 text-center text-sm text-neutral-500">No deposits yet.</p>}
          </div>
        )}

        {tab === 'WITHDRAWALS' && (
          <div className="divide-y divide-neutral-800">
            {txns.withdrawals.map((wd) => (
              <div key={wd._id} className="py-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Withdrawal to {wd.bankAccountId?.bankName} ({wd.bankAccountId?.accountNumberMasked})
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {new Date(wd.createdAt).toLocaleString()}
                    {wd.payoutReference ? ` • UTR: ${wd.payoutReference}` : ''}
                    {wd.rejectionReason ? ` • Reason: ${wd.rejectionReason}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-white">{fmt(wd.amount)}</p>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-yellow-400/10 text-yellow-300">
                    {wd.status}
                  </span>
                </div>
              </div>
            ))}
            {txns.withdrawals.length === 0 && (
              <p className="py-6 text-center text-sm text-neutral-500">No withdrawals yet.</p>
            )}
          </div>
        )}

        {tab === 'LEDGER' && (
          <div className="divide-y divide-neutral-800">
            {txns.ledger.map((e) => {
              const isCredit = ['DEPOSIT', 'VALUATION_GAIN', 'SETTLEMENT_CREDIT', 'WITHDRAWAL_REVERSAL'].includes(
                e.transactionType
              );
              return (
                <div key={e._id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        isCredit ? 'bg-emerald-500/15 text-emerald-600' : 'bg-yellow-400/10 text-yellow-600'
                      }`}
                    >
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{e.description || e.transactionType}</p>
                      <p className="text-[11px] text-neutral-500">
                        {e.transactionId} • {new Date(e.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <p className={`text-sm font-bold ${isCredit ? 'text-emerald-600' : 'text-white'}`}>
                    {isCredit ? '+' : ''}
                    {fmt(e.amount)}
                  </p>
                </div>
              );
            })}
            {txns.ledger.length === 0 && <p className="py-6 text-center text-sm text-neutral-500">No ledger entries yet.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
