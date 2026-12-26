import React, { useEffect, useState } from 'react';
import { ShieldAlert, Clock, CheckCircle2, Sparkles, Eye, X, Calendar, Percent, Info } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

function getIndicativePerformanceNote(plan) {
  if (plan.riskLevel === 'LOW') return 'Historically targets steady 0.5% – 1.5% / month (market-linked, not guaranteed)';
  if (plan.riskLevel === 'HIGH') return 'Historically targets 2.5% – 5.0% / month (higher volatility, not guaranteed)';
  return 'Historically targets 1.2% – 3.0% / month (performance-linked, not guaranteed)';
}

function getIndicativeDailyPct(plan) {
  if (plan.riskLevel === 'LOW') return 0.25;
  if (plan.riskLevel === 'HIGH') return 0.75;
  return 0.5;
}

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [detailPlan, setDetailPlan] = useState(null);
  const [calcAmount, setCalcAmount] = useState('10000');
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, refreshMe } = useAuth();

  useEffect(() => {
    api.get('/plans').then((res) => setPlans(res.data.plans || []));
  }, []);

  const handleInvest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await api.post('/investments', { planId: selectedPlan._id, amount: Number(amount) });
      setMessage(`Successfully invested ${fmt(amount)} in ${selectedPlan.name}!`);
      setSelectedPlan(null);
      setAmount('');
      await refreshMe();
    } catch (err) {
      setError(err.response?.data?.message || 'Investment failed');
    } finally {
      setLoading(false);
    }
  };

  const feePreview = selectedPlan ? ((Number(amount || 0) * (selectedPlan.transactionFeePct || 0)) / 100).toFixed(2) : 0;
  const netPreview = Math.max(0, Number(amount || 0) - Number(feePreview)).toFixed(2);

  const openDetails = (plan) => {
    setDetailPlan(plan);
    setCalcAmount(String(plan.minInvestment));
  };

  const getMaturityDateStr = (days) => {
    const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-yellow-300 bg-yellow-400/10 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" /> No KYC Required to Invest
          </span>
          <h1 className="text-3xl font-extrabold text-white">Explore Investment Plans</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Click the eye icon on any plan to see full duration, fee breakdown, and performance details.
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-neutral-900 border border-neutral-800 text-xs">
          Available Deposit Balance:{' '}
          <strong className="text-yellow-300 text-sm">{fmt(user?.wallet?.depositBalance)}</strong>
        </div>
      </div>

      {message && <div className="p-4 rounded-2xl bg-emerald-500/15 text-emerald-400 text-sm font-medium">{message}</div>}
      {error && <div className="p-4 rounded-2xl bg-rose-500/15 text-rose-400 text-sm font-medium">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans.map((plan) => (
          <div
            key={plan._id}
            className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                  {plan.category}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-neutral-800 text-neutral-300">
                    {plan.riskLevel}
                  </span>
                  <button
                    type="button"
                    onClick={() => openDetails(plan)}
                    title="View Full Plan Details"
                    className="p-2 rounded-full bg-yellow-400/10 text-yellow-300 hover:bg-yellow-400/20 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h3 className="text-xl font-extrabold text-white">{plan.name}</h3>
              <p className="mt-2 text-xs text-neutral-400 leading-relaxed">{plan.description}</p>

              <div className="mt-5 pt-4 border-t border-neutral-800 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Min Investment</span>
                  <span className="font-bold text-white">{fmt(plan.minInvestment)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Max Investment</span>
                  <span className="font-bold text-white">{fmt(plan.maxInvestment)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Duration
                  </span>
                  <span className="font-bold text-white">{plan.durationDays} Days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Mgmt / Txn Fee</span>
                  <span className="font-semibold text-neutral-200">
                    {plan.managementFeePct}% / {plan.transactionFeePct}%
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => openDetails(plan)}
                className="w-full py-2 rounded-2xl border border-yellow-400/40 text-yellow-300 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-yellow-400/10 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" /> View Details & Timeline
              </button>
              <button
                onClick={() => {
                  setSelectedPlan(plan);
                  setAmount(String(plan.minInvestment));
                  setError('');
                }}
                className="w-full py-3 rounded-2xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold shadow-md shadow-yellow-500/20 hover:opacity-95"
              >
                Invest Now
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Eye Icon: User-Friendly Plan Details Modal */}
      {detailPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                  {detailPlan.category} • {detailPlan.riskLevel} RISK
                </span>
                <h2 className="text-2xl font-extrabold text-white mt-2">{detailPlan.name} Plan</h2>
                <p className="text-xs text-neutral-400 mt-1">{detailPlan.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPlan(null)}
                className="p-2 rounded-full bg-neutral-800 text-neutral-400 hover:bg-neutral-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Time & Return Overview */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-yellow-400/10 border border-yellow-400/30">
                <p className="text-[11px] font-semibold text-yellow-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Lock-in & Maturity Time
                </p>
                <p className="text-lg font-extrabold text-white mt-1">{detailPlan.durationDays} Days</p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Matures on {getMaturityDateStr(detailPlan.durationDays)}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-800 border border-neutral-700">
                <p className="text-[11px] font-semibold text-yellow-300 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> Investment Range
                </p>
                <p className="text-sm font-extrabold text-white mt-1">
                  {fmt(detailPlan.minInvestment)} – {fmt(detailPlan.maxInvestment)}
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">Daily verified valuations</p>
              </div>
            </div>

            {/* Performance & Return Explanation */}
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2">
              <p className="text-xs font-bold text-neutral-100 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-yellow-600" /> How Returns Work
              </p>
              <p className="text-xs text-neutral-300 leading-relaxed">{getIndicativePerformanceNote(detailPlan)}</p>
              <p className="text-[11px] text-neutral-400">
                Your portfolio valuation updates daily from verified asset performance. After {detailPlan.durationDays} days,
                you can request an exit and settle directly to your Available Withdrawal Balance.
              </p>
            </div>

            {/* Day-by-Day Earning Breakdown */}
            {(() => {
              const principal = Math.max(0, Number(calcAmount || 0));
              const dailyPct = getIndicativeDailyPct(detailPlan);
              const dailyEarning = Number(((principal * dailyPct) / 100).toFixed(2));
              const sampleDays = [0, 1, 2, 3, 7, 15, detailPlan.durationDays].filter(
                (d, idx, arr) => d <= detailPlan.durationDays && arr.indexOf(d) === idx
              );
              return (
                <div className="p-4 rounded-2xl border border-yellow-400/30 bg-yellow-400/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-yellow-300">
                      Per-Day Earning Illustration ({dailyPct}% / day)
                    </p>
                    <span className="text-[10px] font-semibold text-yellow-300 bg-yellow-400/20 px-2 py-0.5 rounded-full">
                      +{fmt(dailyEarning)} / day
                    </span>
                  </div>
                  <div className="bg-neutral-900 rounded-xl border border-yellow-400/30 divide-y divide-neutral-800 text-xs">
                    {sampleDays.map((day) => {
                      const totalVal = Number((principal + dailyEarning * day).toFixed(2));
                      const totalGain = Number((dailyEarning * day).toFixed(2));
                      return (
                        <div key={day} className="px-3 py-2 flex items-center justify-between">
                          <span className="font-semibold text-neutral-300">
                            {day === 0 ? 'Day 0 (Invested)' : day === detailPlan.durationDays ? `Day ${day} (Maturity)` : `Day ${day}`}
                          </span>
                          <div className="text-right">
                            <span className="font-bold text-white">{fmt(totalVal)}</span>
                            {day > 0 && (
                              <span className="ml-2 text-[11px] font-semibold text-emerald-600">
                                (+{fmt(totalGain)})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-neutral-500">
                    *Illustrative example based on {fmt(principal)} at {dailyPct}%/day. Actual daily earnings vary with verified performance.
                  </p>
                </div>
              );
            })()}

            {/* Fee Breakdown & Calculator */}
            <div className="p-4 rounded-2xl border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-neutral-100 flex items-center gap-1.5">
                  <Percent className="w-4 h-4 text-neutral-800" /> Investment & Fee Calculator
                </p>
                <input
                  type="number"
                  min={detailPlan.minInvestment}
                  max={detailPlan.maxInvestment}
                  value={calcAmount}
                  onChange={(e) => setCalcAmount(e.target.value)}
                  className="w-32 px-3 py-1.5 rounded-xl border border-neutral-800 text-xs font-bold text-right"
                />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-400">
                  <span>Transaction Fee ({detailPlan.transactionFeePct}%)</span>
                  <span>₹{((Number(calcAmount || 0) * detailPlan.transactionFeePct) / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Management Fee (pro-rated)</span>
                  <span>{detailPlan.managementFeePct}% / month</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Exit Settlement Fee</span>
                  <span>{detailPlan.exitFeePct}% at maturity exit</span>
                </div>
                <div className="flex justify-between font-bold text-white pt-2 border-t border-neutral-800">
                  <span>Net Capital Allocated</span>
                  <span>
                    {fmt(
                      Math.max(0, Number(calcAmount || 0) - (Number(calcAmount || 0) * detailPlan.transactionFeePct) / 100)
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-[11px] text-neutral-400 flex items-start gap-2 bg-amber-500/150/10 p-3 rounded-2xl border border-amber-500/20">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Eligibility:</strong> {detailPlan.eligibilityRules} • {detailPlan.disclaimer}
              </span>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDetailPlan(null)}
                className="flex-1 py-3 rounded-2xl border border-neutral-800 text-sm font-semibold text-neutral-300"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = detailPlan;
                  setDetailPlan(null);
                  setSelectedPlan(p);
                  setAmount(String(calcAmount || p.minInvestment));
                  setError('');
                }}
                className="flex-1 py-3 rounded-2xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold shadow-md"
              >
                Invest {fmt(calcAmount || detailPlan.minInvestment)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invest Confirmation Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-neutral-900 rounded-3xl max-w-md w-full p-7 shadow-2xl">
            <h3 className="text-xl font-extrabold text-white">Invest in {selectedPlan.name}</h3>
            <p className="text-xs text-neutral-400 mt-1">
              Duration: {selectedPlan.durationDays} days • Funded from Deposit Balance
            </p>
            <form onSubmit={handleInvest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 mb-1">Investment Amount (₹)</label>
                <input
                  type="number"
                  required
                  min={selectedPlan.minInvestment}
                  max={selectedPlan.maxInvestment}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-neutral-800 text-base font-bold focus:outline-none focus:ring-2 focus:ring-yellow-400"
                />
              </div>

              <div className="p-4 rounded-2xl bg-neutral-950 space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-400">
                  <span>Transaction Fee ({selectedPlan.transactionFeePct}%)</span>
                  <span>₹{feePreview}</span>
                </div>
                <div className="flex justify-between font-bold text-white pt-1 border-t border-neutral-800">
                  <span>Net Invested Capital</span>
                  <span>₹{Number(netPreview).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="flex-1 py-3 rounded-2xl border border-neutral-800 text-sm font-semibold text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 rounded-2xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {loading ? 'Processing...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
