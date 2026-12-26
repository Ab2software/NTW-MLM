import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Wallet,
  ArrowDownToLine,
  ShieldCheck,
  Bell,
  LogOut,
  Users,
  FileSpreadsheet,
  Sliders,
  CheckCircle2,
  BookOpen,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === 'ADMIN';

  const userNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/plans', label: 'Investment Plans', icon: TrendingUp },
    { to: '/investments', label: 'My Investments', icon: Briefcase },
    { to: '/wallet', label: 'Wallet & Deposits', icon: Wallet },
    { to: '/withdrawals', label: 'Withdrawals', icon: ArrowDownToLine },
    { to: '/kyc', label: 'KYC Verification', icon: ShieldCheck },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ];

  const adminNav = [
    { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users & KYC', icon: Users },
    { to: '/admin/deposits', label: 'QR & Deposits', icon: Wallet },
    { to: '/admin/plans', label: 'Plans & Valuations', icon: Sliders },
    { to: '/admin/exits', label: 'Exits & Settlements', icon: CheckCircle2 },
    { to: '/admin/withdrawals', label: 'Withdrawals & Payouts', icon: ArrowDownToLine },
    { to: '/admin/ledger', label: 'Financial Ledger', icon: BookOpen },
  ];

  const navItems = isAdmin ? adminNav : userNav;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-neutral-950">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-neutral-900 border-r border-neutral-800 transform transition-transform lg:translate-x-0 lg:static lg:inset-auto ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-neutral-800">
          <Link to={isAdmin ? '/admin' : '/dashboard'} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-950 border border-yellow-400/40 flex items-center justify-center text-yellow-400 font-bold shadow-sm">
              W
            </div>
            <div>
              <span className="font-bold text-white tracking-tight">WealthVault</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-yellow-600">
                {isAdmin ? 'Admin Console' : 'Investor Portal'}
              </span>
            </div>
          </Link>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-neutral-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-yellow-400 text-neutral-950 hover:bg-yellow-300 shadow-sm'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-neutral-800">
          <div className="mb-3 px-3 py-2 rounded-xl bg-neutral-950">
            <p className="text-xs font-semibold text-neutral-100 truncate">{user?.name}</p>
            <p className="text-[11px] text-neutral-400 truncate">{user?.email}</p>
            {!isAdmin && (
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  user?.kycStatus === 'APPROVED'
                    ? 'bg-emerald-100 text-emerald-400'
                    : user?.kycStatus === 'PENDING'
                    ? 'bg-amber-100 text-amber-400'
                    : 'bg-slate-200 text-neutral-200'
                }`}
              >
                KYC: {user?.kycStatus}
              </span>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-500/150/15 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between px-4 lg:px-8">
          <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg text-neutral-300 hover:bg-neutral-800">
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-xs text-neutral-400 hidden sm:block">
            Verified Financial Ledger • Double-Entry Accounting • No Synthetic Returns
          </div>
          <div className="flex items-center gap-3">
            {!isAdmin && (
              <Link
                to="/wallet"
                className="px-3 py-1.5 rounded-xl bg-yellow-400/10 text-yellow-300 text-xs font-semibold hover:bg-yellow-400/20"
              >
                Deposit: ₹{(user?.wallet?.depositBalance || 0).toLocaleString('en-IN')}
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
