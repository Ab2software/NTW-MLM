import React, { useEffect, useState } from 'react';
import api from '../../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminExitsPage() {
  const [exits, setExits] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const { data } = await api.get('/admin/exits');
    setExits(data.exits || []);
    setSettlements(data.settlements || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleReview = async (id, status) => {
    await api.patch(`/admin/exits/${id}`, { status });
    setMsg(`Exit request ${status}`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Exit Requests & Settlements</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Exit Requests</div>
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">Investor</th>
              <th className="px-5 py-3">Plan</th>
              <th className="px-5 py-3">Valuation</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {exits.map((ex) => (
              <tr key={ex._id}>
                <td className="px-5 py-3">
                  <p className="font-semibold">{ex.userId?.name}</p>
                  <p className="text-xs text-neutral-400">{ex.userId?.email}</p>
                </td>
                <td className="px-5 py-3">{ex.investmentId?.planId?.name}</td>
                <td className="px-5 py-3 font-bold">{fmt(ex.valuationAtRequest)}</td>
                <td className="px-5 py-3 text-xs font-semibold">{ex.status}</td>
                <td className="px-5 py-3 flex gap-2">
                  {ex.status === 'PENDING' && (
                    <>
                      <button
                        onClick={() => handleReview(ex._id, 'APPROVED')}
                        className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Approve & Settle
                      </button>
                      <button
                        onClick={() => handleReview(ex._id, 'REJECTED')}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {exits.length === 0 && (
              <tr>
                <td colSpan="5" className="px-5 py-6 text-center text-neutral-500">
                  No exit requests yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Settlement Statements</div>
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-950 uppercase text-neutral-400">
            <tr>
              <th className="px-4 py-3">Statement #</th>
              <th className="px-4 py-3">Principal</th>
              <th className="px-4 py-3">Gross Valuation</th>
              <th className="px-4 py-3">Exit Fee</th>
              <th className="px-4 py-3">Net Settled</th>
              <th className="px-4 py-3">Realized P&L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {settlements.map((s) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-mono font-semibold">{s.statementNumber}</td>
                <td className="px-4 py-3">{fmt(s.principalAmount)}</td>
                <td className="px-4 py-3">{fmt(s.grossValuation)}</td>
                <td className="px-4 py-3">{fmt(s.exitFee)}</td>
                <td className="px-4 py-3 font-bold">{fmt(s.netSettlementAmount)}</td>
                <td className={`px-4 py-3 font-bold ${s.realizedPnL >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {fmt(s.realizedPnL)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
