import React, { useEffect, useState } from 'react';
import api from '../../api/client';

const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export default function AdminLedgerPage() {
  const [entries, setEntries] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/admin/ledger'), api.get('/admin/audit-logs')]).then(([lRes, aRes]) => {
      setEntries(lRes.data.entries || []);
      setLogs(aRes.data.logs || []);
    });
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Financial Ledger & Audit Logs</h1>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Double-Entry Financial Ledger</div>
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-950 uppercase text-neutral-400">
            <tr>
              <th className="px-4 py-3">Txn ID</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Debit</th>
              <th className="px-4 py-3">Credit</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {entries.map((e) => (
              <tr key={e._id}>
                <td className="px-4 py-3 font-mono font-semibold">{e.transactionId}</td>
                <td className="px-4 py-3">{e.userId?.email}</td>
                <td className="px-4 py-3">{e.transactionType}</td>
                <td className="px-4 py-3 text-neutral-400">{e.debitAccount}</td>
                <td className="px-4 py-3 text-neutral-400">{e.creditAccount}</td>
                <td className="px-4 py-3 font-bold">{fmt(e.amount)}</td>
                <td className="px-4 py-3 text-neutral-400">{new Date(e.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-neutral-900 rounded-2xl border border-neutral-800 shadow-sm overflow-x-auto">
        <div className="px-5 py-4 border-b border-neutral-800 font-bold text-sm">Admin Activity Audit Trail</div>
        <table className="w-full text-left text-xs">
          <thead className="bg-neutral-950 uppercase text-neutral-400">
            <tr>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="px-4 py-3 font-semibold">{l.adminId?.email}</td>
                <td className="px-4 py-3">{l.action}</td>
                <td className="px-4 py-3 text-neutral-400">
                  {l.targetType} ({l.targetId})
                </td>
                <td className="px-4 py-3 text-neutral-400">{new Date(l.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
