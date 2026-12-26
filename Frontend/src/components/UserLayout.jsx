import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Wallet, LogOut, Menu, X, ShieldCheck, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

export default function UserLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setUnread(res.data.unreadCount || 0))
      .catch(() => {});
  }, [location.pathname]);

  const navLinks = [
    { to: '/dashboard', label: 'Portfolio' },
    { to: '/plans', label: 'Explore Plans' },
    { to: '/investments', label: 'My Investments' },
    { to: '/wallet', label: 'Wallet & Deposit' },
    { to: '/withdrawals', label: 'Withdrawals' },
    { to: '/kyc', label: 'KYC' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100">
      {/* Top Website Navbar */}
      <header className="sticky top-0 z-40 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-neutral-950 border border-yellow-400/40 flex items-center justify-center text-yellow-400 font-bold shadow-md shadow-yellow-500/20">
                W
              </div>
              <span className="text-lg font-extrabold tracking-tight text-yellow-400">
                WealthVault
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                      active
                        ? 'bg-yellow-400/10 text-yellow-300 font-semibold'
                        : 'text-neutral-300 hover:text-white hover:bg-neutral-800/70'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/wallet"
              className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-neutral-900 to-neutral-800 border border-yellow-400/40/60 text-xs font-semibold text-yellow-300 hover:shadow-sm transition-all"
            >
              <Wallet className="w-3.5 h-3.5 text-yellow-600" />
              <span>₹{(user?.wallet?.depositBalance || 0).toLocaleString('en-IN')}</span>
            </Link>

            <Link
              to="/notifications"
              className="relative p-2 rounded-full text-neutral-300 hover:bg-neutral-800 transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-purple-600 ring-2 ring-white" />
              )}
            </Link>

            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-neutral-800">
              <div className="text-right">
                <p className="text-xs font-semibold text-neutral-100 leading-tight">{user?.name}</p>
                <p className="text-[10px] font-medium text-neutral-400 flex items-center justify-end gap-1">
                  <ShieldCheck className="w-3 h-3 text-yellow-600" />
                  KYC: {user?.kycStatus}
                </p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-500/150/15 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-xl text-neutral-300 hover:bg-neutral-800"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-neutral-800 bg-neutral-900 px-4 py-3 space-y-1">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-xl text-sm font-medium ${
                  location.pathname === item.to ? 'bg-yellow-400/10 text-yellow-300 font-semibold' : 'text-neutral-200'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <button
              onClick={handleLogout}
              className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-500/150/15"
            >
              Sign Out
            </button>
          </div>
        )}
      </header>

      {/* Main Website Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>

      {/* Clean Consumer Footer */}
      <footer className="border-t border-neutral-800 bg-neutral-900 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <p>© {new Date().getFullYear()} WealthVault Investment Management. All rights reserved.</p>
          <p>Investments are subject to market & business performance risks. Verified ledger accounting.</p>
        </div>
      </footer>
    </div>
  );
}
