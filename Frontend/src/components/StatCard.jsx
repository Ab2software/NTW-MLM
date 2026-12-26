import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'purple' }) {
  const accents = {
    purple: 'bg-yellow-400/10 text-yellow-300',
    blue: 'bg-neutral-800 text-yellow-300',
    emerald: 'bg-emerald-500/15 text-emerald-400',
    amber: 'bg-amber-500/15 text-amber-400',
    rose: 'bg-rose-500/15 text-rose-400',
  };

  return (
    <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">{title}</p>
          <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-neutral-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl ${accents[accent] || accents.purple}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <div className={`mt-3 text-xs font-semibold ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {trend >= 0 ? `+${trend}%` : `${trend}%`} vs principal
        </div>
      )}
    </div>
  );
}
