import React, { useEffect, useState } from 'react';
import { Users, ShieldCheck, Briefcase, TrendingUp, Clock, ArrowDownToLine, Wallet, CheckCircle } from 'lucide-react';
import api from '../../api/client';
import StatCard from '../../components/StatCard';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminDashboard() {
  const [kpis, setKpis] = useState(null);
  const [msg, setMsg] = useState('');

  const load = () => api.get('/admin/dashboard').then((res) => setKpis(res.data.kpis));

  useEffect(() => {
    load();
  }, []);

  const checkMaturity = async () => {
    const { data } = await api.post('/admin/investments/check-maturity');
    setMsg(data.message);
    load();
  };

  if (!kpis) return <div className="text-sm text-neutral-400">Loading admin dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Admin Executive Dashboard</h1>
          <p className="text-sm text-neutral-400">Platform-wide financial overview, KYC compliance, and operations</p>
        </div>
        <button
          onClick={checkMaturity}
          className="px-4 py-2 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold"
        >
          Run Maturity Check
        </button>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Registered Users" value={kpis.totalUsers} icon={Users} accent="purple" />
        <StatCard title="KYC Verified Users" value={kpis.verifiedUsers} icon={ShieldCheck} accent="emerald" />
        <StatCard title="Active Invested" value={fmt(kpis.activeInvestmentAmount)} icon={Briefcase} accent="blue" />
        <StatCard title="Portfolio Valuation" value={fmt(kpis.currentPortfolioValuation)} icon={TrendingUp} accent="purple" />
        <StatCard
          title="Realized P&L"
          value={fmt(kpis.realizedProfitLoss)}
          icon={CheckCircle}
          accent={kpis.realizedProfitLoss >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard title="Total Deposits" value={fmt(kpis.totalDeposits)} icon={Wallet} accent="blue" />
        <StatCard title="Pending Exits" value={kpis.pendingExitRequests} icon={Clock} accent="amber" />
        <StatCard title="Pending Withdrawals" value={kpis.pendingWithdrawals} icon={ArrowDownToLine} accent="rose" />
      </div>
    </div>
  );
}
