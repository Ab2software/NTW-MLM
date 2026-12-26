require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const InvestmentPlan = require('../models/InvestmentPlan');

async function seed() {
  await connectDB();

  // Seed Admin
  const adminEmail = 'admin@wealthvault.in';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Platform Admin',
      email: adminEmail,
      phone: '9999999999',
      passwordHash: await bcrypt.hash('Admin@123', 12),
      role: 'ADMIN',
      isOtpVerified: true,
      kycStatus: 'APPROVED',
    });
    await UserProfile.create({ userId: admin._id });
    console.log('Seeded Admin: admin@wealthvault.in / Admin@123');
  }

  // Seed Demo Investor (no KYC yet so user can test deposit without KYC & KYC gate on withdrawal)
  const demoEmail = 'investor@wealthvault.in';
  let investor = await User.findOne({ email: demoEmail });
  if (!investor) {
    investor = await User.create({
      name: 'Aarav Sharma',
      email: demoEmail,
      phone: '9876543210',
      passwordHash: await bcrypt.hash('Investor@123', 12),
      role: 'USER',
      isOtpVerified: true,
      kycStatus: 'NOT_SUBMITTED',
    });
    await UserProfile.create({ userId: investor._id, city: 'Mumbai', state: 'Maharashtra' });
    console.log('Seeded Demo User: investor@wealthvault.in / Investor@123');
  }

  // Seed 4 Example Plans
  const plansCount = await InvestmentPlan.countDocuments();
  if (plansCount === 0) {
    await InvestmentPlan.insertMany([
      {
        name: 'Starter',
        description: 'Short-term diversified liquidity & debt instrument portfolio.',
        minInvestment: 1000,
        maxInvestment: 50000,
        durationDays: 30,
        category: 'Short-Term Debt',
        riskLevel: 'LOW',
        managementFeePct: 0.5,
        transactionFeePct: 0.25,
        exitFeePct: 0.25,
        status: 'ACTIVE',
      },
      {
        name: 'Growth',
        description: 'Balanced allocation across verified corporate bonds and index equities.',
        minInvestment: 5000,
        maxInvestment: 250000,
        durationDays: 60,
        category: 'Balanced Growth',
        riskLevel: 'MEDIUM',
        managementFeePct: 1.0,
        transactionFeePct: 0.5,
        exitFeePct: 0.5,
        status: 'ACTIVE',
      },
      {
        name: 'Premium',
        description: 'Active multi-asset strategy with quarterly performance reporting.',
        minInvestment: 10000,
        maxInvestment: 1000000,
        durationDays: 90,
        category: 'Multi-Asset',
        riskLevel: 'MEDIUM',
        managementFeePct: 1.25,
        transactionFeePct: 0.5,
        exitFeePct: 0.5,
        status: 'ACTIVE',
      },
      {
        name: 'Business Plus',
        description: 'Institutional-grade business credit & structured enterprise portfolio.',
        minInvestment: 50000,
        maxInvestment: 5000000,
        durationDays: 180,
        category: 'Enterprise Credit',
        riskLevel: 'HIGH',
        managementFeePct: 1.5,
        transactionFeePct: 0.5,
        exitFeePct: 0.5,
        status: 'ACTIVE',
      },
    ]);
    console.log('Seeded 4 Investment Plans (Starter, Growth, Premium, Business Plus)');
  }

  console.log('Seed completed.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
