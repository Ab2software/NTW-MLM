import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, TrendingUp, Lock, Wallet, CheckCircle2, Clock, Calculator } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState([]);
  const [calcPlanId, setCalcPlanId] = useState('');
  const [calcAmount, setCalcAmount] = useState(10000);
  const [calcDays, setCalcDays] = useState(60);

  useEffect(() => {
    api
      .get('/plans')
      .then((res) => {
        const list = res.data.plans || [];
        setPlans(list);
        if (list.length > 0) {
          setCalcPlanId(list[0]._id);
          setCalcAmount(list[0].minInvestment);
          setCalcDays(list[0].durationDays);
        }
      })
      .catch(() => {});
  }, []);

  const activeCalcPlan = plans.find((p) => p._id === calcPlanId) || plans[0];
  const dailyRatePct =
    activeCalcPlan?.riskLevel === 'LOW' ? 0.25 : activeCalcPlan?.riskLevel === 'HIGH' ? 0.75 : 0.5;
  const txnFeePct = activeCalcPlan?.transactionFeePct ?? 0.5;
  const numericCalcAmt = Math.max(0, Number(calcAmount || 0));
  const txnFeeAmt = Number(((numericCalcAmt * txnFeePct) / 100).toFixed(2));
  const netCapital = Math.max(0, numericCalcAmt - txnFeeAmt);
  const dailyEarning = Number(((netCapital * dailyRatePct) / 100).toFixed(2));
  const estimatedReturn = Number((dailyEarning * Number(calcDays || 0)).toFixed(2));
  const totalMaturityValue = Number((netCapital + estimatedReturn).toFixed(2));

  return (
    <div className="min-h-screen bg-neutral-900 text-white">
      {/* Public Website Navbar */}
      <header className="sticky top-0 z-40 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-950 border border-yellow-400/40 flex items-center justify-center text-yellow-400 font-bold shadow-md shadow-yellow-500/20">
              W
            </div>
            <span className="text-lg font-extrabold tracking-tight text-yellow-400">
              WealthVault
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-neutral-300">
            <a href="#plans" className="hover:text-yellow-300 transition-colors">Investment Plans</a>
            <a href="#calculator" className="hover:text-yellow-300 transition-colors">Calculator</a>
            <a href="#how-it-works" className="hover:text-yellow-300 transition-colors">How It Works</a>
            <a href="#security" className="hover:text-yellow-300 transition-colors">Security & Ledger</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/dashboard'}
                className="px-5 py-2.5 rounded-full bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold shadow-md shadow-yellow-500/20 hover:opacity-95"
              >
                Go to {user.role === 'ADMIN' ? 'Admin Console' : 'My Portfolio'}
              </Link>
            ) : (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-semibold text-neutral-200 hover:text-yellow-300">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-full bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold shadow-md shadow-yellow-500/20 hover:opacity-95"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 pt-16 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-yellow-400/20 text-yellow-300 text-xs font-semibold mb-6">
              <ShieldCheck className="w-4 h-4" /> Double-Entry Ledger • Transparent Valuations
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.15]">
              Smart, Transparent{' '}
              <span className="text-yellow-400">
                Wealth Management
              </span>{' '}
              Built on Real Performance.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-neutral-300 leading-relaxed max-w-xl">
              Deposit funds and start investing in minutes without upfront KYC friction. Track daily verified valuations,
              monitor actual profit & loss, and withdraw seamlessly after KYC verification.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to={user ? '/plans' : '/register'}
                className="px-7 py-3.5 rounded-full bg-yellow-400 text-neutral-950 hover:bg-yellow-300 font-semibold text-sm shadow-lg shadow-yellow-500/25 flex items-center gap-2 hover:opacity-95"
              >
                Start Investing <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#plans"
                className="px-7 py-3.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-200 font-semibold text-sm hover:bg-neutral-950"
              >
                View Plans
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-medium text-neutral-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Deposit without KYC
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> KYC at Withdrawal
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> No Fake Daily Profits
              </span>
            </div>
          </div>

          {/* Hero Visual Card */}
          <div className="bg-neutral-900 rounded-3xl border border-neutral-800 shadow-2xl shadow-neutral-900/15 p-7 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Sample Portfolio</p>
                <p className="text-3xl font-extrabold text-white mt-1">₹2,48,500</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                Verified Valuation
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-yellow-400/10">
                <p className="text-xs text-neutral-400">Active Plans</p>
                <p className="text-lg font-bold text-yellow-300 mt-1">Growth & Premium</p>
              </div>
              <div className="p-4 rounded-2xl bg-neutral-800">
                <p className="text-xs text-neutral-400">Accounting</p>
                <p className="text-lg font-bold text-yellow-300 mt-1">Double-Entry</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 text-xs text-neutral-300">
              Every rupee is tracked across 6 segregated wallet balances with immutable audit trails and verified settlement statements.
            </div>
          </div>
        </div>
      </section>

      {/* Investment Plans Section */}
      <section id="plans" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-white">Curated Investment Plans</h2>
          <p className="mt-3 text-sm text-neutral-400">
            Choose a duration and risk profile that fits your goals. All returns are based on verified asset performance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => (
            <div
              key={plan._id}
              className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full bg-yellow-400/10 text-yellow-300 text-xs font-semibold">
                    {plan.category}
                  </span>
                  <span className="text-xs font-bold text-neutral-500">{plan.riskLevel}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                <p className="mt-2 text-xs text-neutral-400 leading-relaxed">{plan.description}</p>
                <div className="mt-5 pt-4 border-t border-neutral-800 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Minimum</span>
                    <span className="font-bold text-white">₹{plan.minInvestment.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Duration
                    </span>
                    <span className="font-bold text-white">{plan.durationDays} Days</span>
                  </div>
                </div>
              </div>
              <Link
                to={user ? '/plans' : '/register'}
                className="mt-6 w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-center text-sm font-semibold hover:opacity-95"
              >
                Invest in {plan.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Return Calculator Section */}
      <section id="calculator" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-950 rounded-3xl border border-yellow-400/30 p-7 sm:p-10 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-10 items-stretch">
            <div className="flex-1 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-yellow-400/20 text-yellow-300 text-xs font-semibold">
                <Calculator className="w-4 h-4" /> Investment Return Calculator
              </div>
              <h2 className="text-3xl font-extrabold text-white">Estimate Your Potential Returns</h2>
              <p className="text-sm text-neutral-400">
                Select a plan, enter your investment amount, and choose a duration to see indicative daily & maturity returns.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-neutral-200 mb-1.5">Select Investment Plan</label>
                  <select
                    value={calcPlanId}
                    onChange={(e) => {
                      const chosen = plans.find((p) => p._id === e.target.value);
                      setCalcPlanId(e.target.value);
                      if (chosen) {
                        setCalcAmount(chosen.minInvestment);
                        setCalcDays(chosen.durationDays);
                      }
                    }}
                    className="w-full px-4 py-3 rounded-2xl border border-neutral-800 bg-neutral-900 text-sm font-semibold text-neutral-100"
                  >
                    {plans.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.durationDays} Days • {p.riskLevel} Risk)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-neutral-200 mb-1.5">
                    <span>Investment Amount (₹)</span>
                    <span className="text-yellow-300 font-bold">₹{numericCalcAmt.toLocaleString('en-IN')}</span>
                  </div>
                  <input
                    type="number"
                    min="500"
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-800 bg-neutral-900 text-sm font-bold mb-2"
                  />
                  <input
                    type="range"
                    min={activeCalcPlan?.minInvestment || 1000}
                    max={Math.min(activeCalcPlan?.maxInvestment || 500000, 500000)}
                    step="500"
                    value={numericCalcAmt}
                    onChange={(e) => setCalcAmount(Number(e.target.value))}
                    className="w-full accent-yellow-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-neutral-200 mb-1.5">
                    <span>Time Duration (Days)</span>
                    <span className="text-yellow-300 font-bold">{calcDays} Days</span>
                  </div>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={calcDays}
                    onChange={(e) => setCalcDays(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl border border-neutral-800 bg-neutral-900 text-sm font-bold mb-2"
                  />
                  <input
                    type="range"
                    min="1"
                    max="365"
                    value={calcDays}
                    onChange={(e) => setCalcDays(Number(e.target.value))}
                    className="w-full accent-neutral-900"
                  />
                </div>
              </div>
            </div>

            <div className="lg:w-[420px] bg-neutral-900 rounded-3xl border border-neutral-800 p-7 shadow-lg flex flex-col justify-between">
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">Estimated Maturity Value</p>
                <p className="text-4xl font-extrabold text-yellow-400">
                  ₹{totalMaturityValue.toLocaleString('en-IN')}
                </p>

                <div className="pt-4 border-t border-neutral-800 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Invested Amount</span>
                    <span className="font-bold text-white">₹{numericCalcAmt.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-neutral-400">Transaction Fee ({txnFeePct}%)</span>
                    <span className="text-neutral-200">-₹{txnFeeAmt.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Per-Day Earning ({dailyRatePct}%/day)</span>
                    <span className="font-bold text-emerald-600">+₹{dailyEarning.toLocaleString('en-IN')} / day</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Total Return ({calcDays} days)</span>
                    <span className="font-bold text-emerald-600">+₹{estimatedReturn.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <Link
                  to={user ? '/plans' : '/register'}
                  className="block w-full py-3 rounded-2xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-center text-sm font-semibold shadow-md hover:opacity-95"
                >
                  Invest in {activeCalcPlan?.name || 'Plan'}
                </Link>
                <p className="text-[10px] text-neutral-500 leading-relaxed">
                  *Indicative projection only. Actual returns are calculated from verified daily business performance and are not guaranteed.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-neutral-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-center text-white mb-12">How WealthVault Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Deposit Without KYC', desc: 'Add funds to your Deposit Wallet via approved payment gateways.', icon: Wallet },
              { step: '02', title: 'Choose a Plan', desc: 'Invest in Starter, Growth, Premium, or Business Plus.', icon: TrendingUp },
              { step: '03', title: 'Verified Valuations', desc: 'Track daily performance updates from audited sources.', icon: ShieldCheck },
              { step: '04', title: 'KYC & Withdraw', desc: 'Complete KYC at withdrawal time and settle to your bank.', icon: Lock },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="bg-neutral-900 rounded-3xl p-6 border border-neutral-800 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-2xl bg-yellow-400/10 text-yellow-300 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-extrabold text-slate-300">{item.step}</span>
                  </div>
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-xs text-neutral-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section id="security" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="rounded-3xl bg-neutral-950 border border-yellow-400/30 p-10 text-white shadow-xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Institutional-Grade Financial Integrity</h2>
          <p className="mt-3 text-sm text-neutral-300 max-w-2xl mx-auto">
            No synthetic profits, no cross-investor payouts. Every balance is reconciled with double-entry ledger records,
            encrypted PII, and full auditability.
          </p>
          <Link
            to={user ? '/dashboard' : '/register'}
            className="inline-block mt-6 px-7 py-3 rounded-full bg-neutral-900 text-yellow-300 font-bold text-sm hover:bg-yellow-400/10"
          >
            {user ? 'Open Dashboard' : 'Create Free Account'}
          </Link>
        </div>
      </section>

      <footer className="border-t border-neutral-800 py-8 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} WealthVault Investment Management Platform. All returns subject to market performance.
      </footer>
    </div>
  );
}
