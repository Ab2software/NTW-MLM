import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import UserLayout from './components/UserLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import UserDashboard from './pages/UserDashboard';
import PlansPage from './pages/PlansPage';
import InvestmentsPage from './pages/InvestmentsPage';
import WalletPage from './pages/WalletPage';
import WithdrawalsPage from './pages/WithdrawalsPage';
import KycPage from './pages/KycPage';
import NotificationsPage from './pages/NotificationsPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminUserDetailPage from './pages/admin/AdminUserDetailPage';
import AdminDepositsPage from './pages/admin/AdminDepositsPage';
import AdminPlansPage from './pages/admin/AdminPlansPage';
import AdminExitsPage from './pages/admin/AdminExitsPage';
import AdminWithdrawalsPage from './pages/admin/AdminWithdrawalsPage';
import AdminLedgerPage from './pages/admin/AdminLedgerPage';

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-sm text-neutral-400">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} replace />;
  }
  const Wrapper = role === 'ADMIN' ? Layout : UserLayout;
  return <Wrapper>{children}</Wrapper>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* User Website Portal (Top Navbar Consumer UI) */}
          <Route path="/dashboard" element={<ProtectedRoute role="USER"><UserDashboard /></ProtectedRoute>} />
          <Route path="/plans" element={<ProtectedRoute role="USER"><PlansPage /></ProtectedRoute>} />
          <Route path="/investments" element={<ProtectedRoute role="USER"><InvestmentsPage /></ProtectedRoute>} />
          <Route path="/wallet" element={<ProtectedRoute role="USER"><WalletPage /></ProtectedRoute>} />
          <Route path="/withdrawals" element={<ProtectedRoute role="USER"><WithdrawalsPage /></ProtectedRoute>} />
          <Route path="/kyc" element={<ProtectedRoute role="USER"><KycPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute role="USER"><NotificationsPage /></ProtectedRoute>} />

          {/* Admin Console (Sidebar Admin UI) */}
          <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute role="ADMIN"><AdminUsersPage /></ProtectedRoute>} />
          <Route path="/admin/users/:id" element={<ProtectedRoute role="ADMIN"><AdminUserDetailPage /></ProtectedRoute>} />
          <Route path="/admin/deposits" element={<ProtectedRoute role="ADMIN"><AdminDepositsPage /></ProtectedRoute>} />
          <Route path="/admin/plans" element={<ProtectedRoute role="ADMIN"><AdminPlansPage /></ProtectedRoute>} />
          <Route path="/admin/exits" element={<ProtectedRoute role="ADMIN"><AdminExitsPage /></ProtectedRoute>} />
          <Route path="/admin/withdrawals" element={<ProtectedRoute role="ADMIN"><AdminWithdrawalsPage /></ProtectedRoute>} />
          <Route path="/admin/ledger" element={<ProtectedRoute role="ADMIN"><AdminLedgerPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
