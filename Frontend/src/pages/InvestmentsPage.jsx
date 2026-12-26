import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Eye, TrendingUp } from 'lucide-react';
import api from '../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function InvestmentsPage() {
  const [investments, setInvestments] = useState([]);
  const [detail, setDetail] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = () => api.get('/investments').then((res) => setInvestments(res.data.investments || []));

  useEffect(() => {
    load();
  }, []);

  const viewDetails = async (id) => {
    const { data } = await api.get(`/investments/${id}`);
    setDetail(data);
  };

  const requestExit = async (id) => {
    setErr('');
    setMsg('');
    try {
      await api.post(`/investments/${id}/exit`);
      setMsg('Exit request submitted for admin review.');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to request exit');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-white">My Investments</h1>
        <p className="text-sm text-neutral-400 mt-1">
          Click <strong>Daily Earnings</strong> on any investment to view day-by-day valuation & profit/loss.
        </p>
      </div>

      {msg && <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-2xl bg-rose-500/15 text-rose-400 text-sm">{err}</div>}

      <div className="bg-neutral-900 rounded-3xl border border-neutral-800 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3.5">Plan</th>
              <th className="px-5 py-3.5">Invested</th>
              <th className="px-5 py-3.5">Current Value</th>
              <th className="px-5 py-3.5">Total P&L</th>
              <th className="px-5 py-3.5">Maturity</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {investments.map((inv) => {
              const pnl = inv.status === 'SETTLED' ? inv.realizedPnL : inv.currentValuation - inv.netInvestedAmount;
              const isMatured =
                inv.status === 'MATURED' || (inv.status === 'ACTIVE' && new Date(inv.maturityDate) <= new Date());
              return (
                <tr key={inv._id} className="hover:bg-neutral-800/50">
                  <td className="px-5 py-4 font-bold text-white">{inv.planId?.name}</td>
                  <td className="px-5 py-4">{fmt(inv.netInvestedAmount)}</td>
                  <td className="px-5 py-4 font-bold">{fmt(inv.currentValuation)}</td>
                  <td className={`px-5 py-4 font-bold ${pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {pnl >= 0 ? '+' : ''}
                    {fmt(pnl)}
                  </td>
                  <td className="px-5 py-4 text-xs text-neutral-400">{new Date(inv.maturityDate).toLocaleDateString()}</td>
                  <td className="px-5 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 flex gap-2">
                    <button
                      onClick={() => viewDetails(inv._id)}
                      className="px-3 py-1.5 rounded-xl bg-yellow-400/10 text-xs font-semibold text-yellow-300 hover:bg-yellow-400/20 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Daily Earnings
                    </button>
                    {isMatured && inv.status !== 'EXIT_REQUESTED' && inv.status !== 'SETTLED' && (
                      <button
                        onClick={() => requestExit(inv._id)}
                        className="px-3 py-1.5 rounded-xl bg-neutral-900 text-xs font-semibold text-white hover:bg-neutral-800"
                      >
                        Request Exit
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {investments.length === 0 && (
              <tr>
                <td colSpan="7" className="px-5 py-8 text-center text-neutral-500">
                  No investments found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="bg-neutral-900 rounded-3xl border border-neutral-800 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-yellow-600" />
                Per-Day Earnings & Valuation — {detail.investment?.planId?.name}
              </h3>
              <p className="text-xs text-neutral-400">
                Started on {new Date(detail.investment?.startDate).toLocaleDateString()} • Principal:{' '}
                {fmt(detail.investment?.netInvestedAmount)}
              </p>
            </div>
            <button onClick={() => setDetail(null)} className="text-xs font-semibold text-neutral-400 hover:underline">
              Close
            </button>
          </div>

          {detail.valuations?.length > 0 ? (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={[
                      {
                        date: 'Day 0',
                        Valuation: detail.investment.netInvestedAmount,
                      },
                      ...detail.valuations.map((v, i) => ({
                        date: `Day ${i + 1}`,
                        Valuation: v.newValuation,
                      })),
                    ]}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Valuation" stroke="#EAB308" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="border border-neutral-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-950 text-neutral-400 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Day</th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Daily Earning</th>
                      <th className="px-4 py-2.5">Total Valuation</th>
                      <th className="px-4 py-2.5">Return %</th>
                      <th className="px-4 py-2.5">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800">
                    <tr>
                      <td className="px-4 py-2.5 font-semibold">Day 0 (Start)</td>
                      <td className="px-4 py-2.5 text-neutral-400">
                        {new Date(detail.investment.startDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5 text-neutral-500">—</td>
                      <td className="px-4 py-2.5 font-bold">{fmt(detail.investment.netInvestedAmount)}</td>
                      <td className="px-4 py-2.5 text-neutral-500">0%</td>
                      <td className="px-4 py-2.5 text-neutral-400">Initial Capital</td>
                    </tr>
                    {detail.valuations.map((v, idx) => {
                      const dailyDelta = Number((v.newValuation - v.previousValuation).toFixed(2));
                      return (
                        <tr key={v._id}>
                          <td className="px-4 py-2.5 font-semibold">Day {idx + 1}</td>
                          <td className="px-4 py-2.5 text-neutral-400">
                            {new Date(v.calculationDate).toLocaleDateString()}
                          </td>
                          <td
                            className={`px-4 py-2.5 font-bold ${
                              dailyDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {dailyDelta >= 0 ? '+' : ''}
                            {fmt(dailyDelta)}
                          </td>
                          <td className="px-4 py-2.5 font-bold text-white">{fmt(v.newValuation)}</td>
                          <td className="px-4 py-2.5">{v.returnPct}%</td>
                          <td className="px-4 py-2.5 text-neutral-400">{v.valuationSource}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-2xl bg-neutral-950 text-xs text-neutral-400">
              Day 0 Capital: <strong>{fmt(detail.investment?.netInvestedAmount)}</strong>. Daily verified earnings will
              appear here each day as valuations are published.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
