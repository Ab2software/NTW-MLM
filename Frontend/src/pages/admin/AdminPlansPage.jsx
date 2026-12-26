import React, { useEffect, useState } from 'react';
import api from '../../api/client';

export default function AdminPlansPage() {
  const [plans, setPlans] = useState([]);
  const [planForm, setPlanForm] = useState({
    name: '',
    description: '',
    minInvestment: 1000,
    maxInvestment: 100000,
    durationDays: 30,
    category: 'Balanced Growth',
    riskLevel: 'MEDIUM',
    managementFeePct: 1.0,
    transactionFeePct: 0.5,
    exitFeePct: 0.5,
  });
  const [valForm, setValForm] = useState({ planId: '', returnPct: '0.45', valuationSource: 'Audited NAV Feed' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const { data } = await api.get('/admin/plans');
    const list = data.plans || [];
    setPlans(list);
    if (list.length > 0 && !valForm.planId) {
      setValForm((prev) => ({ ...prev, planId: list[0]._id }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createPlan = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api.post('/admin/plans', planForm);
      setMsg('Investment plan created.');
      setPlanForm({ ...planForm, name: '', description: '' });
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Failed to create plan');
    }
  };

  const togglePlan = async (plan) => {
    const next = plan.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    await api.patch(`/admin/plans/${plan._id}/status`, { status: next });
    load();
  };

  const recordValuation = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const { data } = await api.post('/admin/valuations', {
        planId: valForm.planId,
        returnPct: Number(valForm.returnPct),
        valuationSource: valForm.valuationSource,
      });
      setMsg(data.message);
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Valuation update failed');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Plans & Verified Valuation Engine</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 text-sm">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-500/15 text-rose-400 text-sm">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm">
          <h2 className="font-bold text-white mb-4">Record Daily Verified Valuation</h2>
          <p className="text-xs text-neutral-400 mb-4">
            Supports positive, zero, or negative returns (e.g. -1.25). Updates all active investments in the selected plan.
          </p>
          <form onSubmit={recordValuation} className="space-y-3">
            <select
              value={valForm.planId}
              onChange={(e) => setValForm({ ...valForm, planId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm bg-neutral-900"
            >
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.durationDays} Days)
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              required
              placeholder="Verified Return % (e.g. 0.45 or -0.30)"
              value={valForm.returnPct}
              onChange={(e) => setValForm({ ...valForm, returnPct: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Valuation Source (e.g. Audited Treasury Report)"
              value={valForm.valuationSource}
              onChange={(e) => setValForm({ ...valForm, valuationSource: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-800 text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-yellow-400 text-neutral-950 hover:bg-yellow-300 text-sm font-semibold"
            >
              Publish Verified Valuation
            </button>
          </form>
        </div>

        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 shadow-sm">
          <h2 className="font-bold text-white mb-4">Create Investment Plan</h2>
          <form onSubmit={createPlan} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Plan Name"
              value={planForm.name}
              onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Description"
              value={planForm.description}
              onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-neutral-800 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                placeholder="Min ₹"
                value={planForm.minInvestment}
                onChange={(e) => setPlanForm({ ...planForm, minInvestment: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-neutral-800 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Max ₹"
                value={planForm.maxInvestment}
                onChange={(e) => setPlanForm({ ...planForm, maxInvestment: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-neutral-800 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Days"
                value={planForm.durationDays}
                onChange={(e) => setPlanForm({ ...planForm, durationDays: Number(e.target.value) })}
                className="px-3 py-2 rounded-xl border border-neutral-800 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
              Create Plan
            </button>
          </form>
        </div>
      </div>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-xs uppercase text-neutral-400">
            <tr>
              <th className="px-5 py-3">Plan</th>
              <th className="px-5 py-3">Min / Max</th>
              <th className="px-5 py-3">Duration</th>
              <th className="px-5 py-3">Risk</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {plans.map((p) => (
              <tr key={p._id}>
                <td className="px-5 py-3 font-semibold">{p.name}</td>
                <td className="px-5 py-3 text-xs">
                  ₹{p.minInvestment.toLocaleString('en-IN')} – ₹{p.maxInvestment.toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3">{p.durationDays} Days</td>
                <td className="px-5 py-3 text-xs">{p.riskLevel}</td>
                <td className="px-5 py-3">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-400/10 text-yellow-300">
                    {p.status}
                  </span>
                </td>
                <td className="px-5 py-3">
                  <button
                    onClick={() => togglePlan(p)}
                    className="px-3 py-1 rounded-lg bg-neutral-800 text-xs font-semibold hover:bg-neutral-700"
                  >
                    {p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
