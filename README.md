# WealthVault — Investment Management Platform

A full-stack Investment Management Platform with a **User Portal** and **Admin Panel** built with Node.js, Express, MongoDB Atlas, and React (Vite + Tailwind CSS + Recharts).

## Folder Structure
- `Backend/` — REST API, MongoDB/Mongoose models, double-entry financial ledger, verified valuation engine, maturity & exit engine, withdrawal & KYC enforcement.
- `Frontend/` — React.js User Portal & Admin Panel.
- `docs/` — [ARCHITECTURE.md](docs/ARCHITECTURE.md) with database schema, API endpoints, and UI screen specifications.

## Key Business Rules Implemented
- **Deposits & Investing without KYC**: Users can register, deposit funds, and invest in active plans without completing KYC.
- **KYC Required at Withdrawal**: Submitting a withdrawal request (`POST /api/withdrawals`) strictly requires `kycStatus === 'APPROVED'`.
- **Double-Entry Financial Ledger**: All balance mutations are backed by immutable `FinancialLedger` records.
- **Verified Valuations Only**: Daily valuations are published by Admin with a `valuationSource` and `returnPct` (supporting positive, zero, or negative returns).

## Setup & Running Locally

### 1. Backend
```bash
cd Backend
npm install
npm run seed   # Seeds Admin, Demo Investor, and 4 Plans (Starter, Growth, Premium, Business Plus)
npm run dev    # Starts API on http://localhost:5000
```

### 2. Frontend
```bash
cd Frontend
npm install
npm run dev    # Starts UI on http://localhost:5173
```

### Demo Credentials (after `npm run seed`)
- **Investor**: `investor@wealthvault.in` / `Investor@123` (KYC `NOT_SUBMITTED` — can deposit & invest; KYC required to withdraw)
- **Admin**: `admin@wealthvault.in` / `Admin@123`
# NTW-MLM
