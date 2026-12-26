import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  ArrowUpRight,
  Briefcase,
  CheckCircle,
  Clock,
  ArrowDownToLine,
  Plus,
  Sparkles,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function UserDashboard() {
  const [summary, setSummary] = useState(null);
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/wallet/summary'), api.get('/investments')])
      .then(([sumRes, invRes]) => {
        setSummary(sumRes.data);
        setInvestments(invRes.data.investments || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-neutral-400">Loading your WealthVault portfolio...</div>
    );
  }

  const kpis = summary?.kpis || {};
  const chartData = investments.map((inv) => ({
    name: inv.planId?.name || 'Plan',
    Invested: inv.netInvestedAmount,
    Valuation: inv.currentValuation,
  }));

  return (
    <div className="space-y-8">
      {/* Consumer Hero Portfolio Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-neutral-800 border border-yellow-400/30 p-7 sm:p-9 text-white shadow-xl shadow-neutral-900/20">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-900/15 backdrop-blur-sm text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Verified Live Portfolio
            </div>
            <p className="text-sm text-neutral-300 font-medium">Current Portfolio Valuation</p>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-1">
              {fmt(kpis.currentPortfolioValuation)}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/10 backdrop-blur-sm">
                Invested: <strong className="font-bold">{fmt(kpis.totalInvestedAmount)}</strong>
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/10 backdrop-blur-sm">
                Unrealized P&L:{' '}
                <strong className={kpis.unrealizedProfitLoss >= 0 ? 'text-emerald-300' : 'text-rose-200'}>
                  {kpis.unrealizedProfitLoss >= 0 ? '+' : ''}
                  {fmt(kpis.unrealizedProfitLoss)}
                </strong>
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-neutral-900/10 backdrop-blur-sm">
                Realized P&L: <strong>{fmt(kpis.realizedProfitLoss)}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/wallet"
              className="px-5 py-3 rounded-2xl bg-neutral-900/15 hover:bg-neutral-900/25 backdrop-blur-sm text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Funds
            </Link>
            <Link
              to="/plans"
              className="px-6 py-3 rounded-2xl bg-neutral-900 text-yellow-300 hover:bg-yellow-400/10 text-sm font-bold flex items-center gap-2 shadow-md transition-colors"
            >
              Explore Plans <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Consumer Highlight Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Available to Withdraw',
            value: fmt(kpis.availableWithdrawalBalance),
            sub: `Pending: ${fmt(kpis.pendingWithdrawalBalance)}`,
            icon: Wallet,
            color: 'text-emerald-600 bg-emerald-500/15',
          },
          {
            label: 'Active Investments',
            value: kpis.activeInvestments ?? 0,
            sub: `${kpis.maturedInvestments ?? 0} Matured`,
            icon: Briefcase,
            color: 'text-yellow-600 bg-yellow-400/10',
          },
          {
            label: 'Pending Exit Requests',
            value: kpis.pendingExitRequests ?? 0,
            sub: 'Awaiting settlement',
            icon: Clock,
            color: 'text-amber-600 bg-amber-500/15',
          },
          {
            label: 'Total Withdrawals',
            value: fmt(kpis.totalWithdrawals),
            sub: 'Settled to bank',
            icon: ArrowDownToLine,
            color: 'text-neutral-800 bg-neutral-800',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-neutral-900 rounded-3xl border border-neutral-800 p-5 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${item.color} mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-neutral-400">{item.label}</p>
              <p className="text-2xl font-extrabold text-white mt-1">{item.value}</p>
              <p className="text-[11px] text-neutral-500 mt-1">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Chart + Recent Holdings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Portfolio Growth</h2>
              <p className="text-xs text-neutral-400">Net Invested vs Verified Valuation</p>
            </div>
            <TrendingUp className="w-5 h-5 text-yellow-600" />
          </div>
          {chartData.length === 0 ? (
            <div className="h-60 flex flex-col items-center justify-center text-center text-sm text-neutral-500">
              <p>No active holdings yet.</p>
              <Link to="/plans" className="mt-2 text-yellow-600 font-semibold hover:underline">
                Browse investment plans →
              </Link>
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="userValGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EAB308" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#EAB308" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="Invested" stroke="#171717" fill="none" strokeWidth={2} />
                  <Area type="monotone" dataKey="Valuation" stroke="#EAB308" fill="url(#userValGrad)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">Your Holdings</h2>
              <Link to="/investments" className="text-xs font-semibold text-yellow-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {investments.slice(0, 4).map((inv) => {
                const pnl = inv.currentValuation - inv.netInvestedAmount;
                return (
                  <div key={inv._id} className="p-3.5 rounded-2xl bg-neutral-800/70 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-white">{inv.planId?.name}</p>
                      <p className="text-[11px] text-neutral-400">
                        Matures {new Date(inv.maturityDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">{fmt(inv.currentValuation)}</p>
                      <p className={`text-[11px] font-semibold ${pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {pnl >= 0 ? '+' : ''}
                        {fmt(pnl)}
                      </p>
                    </div>
                  </div>
                );
              })}
              {investments.length === 0 && (
                <p className="text-xs text-neutral-500 py-8 text-center">Start your first investment to see holdings here.</p>
              )}
            </div>
          </div>

          <Link
            to="/kyc"
            className="mt-4 p-3.5 rounded-2xl bg-gradient-to-r from-neutral-900 to-neutral-800 border border-yellow-400/30 flex items-center gap-3 text-xs text-yellow-300 hover:shadow-sm transition-shadow"
          >
            <CheckCircle className="w-5 h-5 text-yellow-600 shrink-0" />
            <span>Keep KYC verified for instant withdrawal eligibility on maturity.</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
