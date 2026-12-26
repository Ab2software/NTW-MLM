const Investment = require('../models/Investment');
const InvestmentPlan = require('../models/InvestmentPlan');
const InvestmentValuation = require('../models/InvestmentValuation');
const InvestmentTransaction = require('../models/InvestmentTransaction');
const User = require('../models/User');
const { recordLedgerEntry } = require('./ledgerService');
const { sendNotification } = require('./notificationService');

/**
 * Recalculate a user's aggregate currentValuation and investedBalance from active/matured/exit_requested investments.
 */
async function syncUserPortfolioWallet(userId) {
  const openInvestments = await Investment.find({
    userId,
    status: { $in: ['ACTIVE', 'MATURED', 'EXIT_REQUESTED'] },
  });
  const totalInvested = openInvestments.reduce((sum, inv) => sum + inv.netInvestedAmount, 0);
  const totalValuation = openInvestments.reduce((sum, inv) => sum + inv.currentValuation, 0);

  await User.findByIdAndUpdate(userId, {
    'wallet.investedBalance': Number(totalInvested.toFixed(2)),
    'wallet.currentValuation': Number(totalValuation.toFixed(2)),
  });
}

/**
 * Apply a verified valuation update to a single investment.
 * Supports positive, zero, or negative returns based on actual verified performance.
 */
async function applyValuationToInvestment({
  investment,
  returnPct,
  valuationSource,
  calculationDate = new Date(),
  notes = '',
  recordedBy,
  applyDailyMgmtFee = true,
}) {
  const plan = await InvestmentPlan.findById(investment.planId);
  const previousValuation = investment.currentValuation;
  const grossChange = Number(((previousValuation * returnPct) / 100).toFixed(2));
  const afterReturn = Math.max(0, Number((previousValuation + grossChange).toFixed(2)));

  // Daily management fee pro-rated from annual/plan fee if enabled
  let mgmtFee = 0;
  if (applyDailyMgmtFee && plan && plan.managementFeePct > 0) {
    mgmtFee = Number(((afterReturn * (plan.managementFeePct / 100)) / 30).toFixed(2));
  }

  const newValuation = Math.max(0, Number((afterReturn - mgmtFee).toFixed(2)));
  const netDelta = Number((newValuation - previousValuation).toFixed(2));

  const valuationRecord = await InvestmentValuation.create({
    investmentId: investment._id,
    userId: investment.userId,
    planId: investment.planId,
    calculationDate,
    previousValuation,
    returnPct,
    managementFeeDeducted: mgmtFee,
    newValuation,
    valuationSource,
    notes,
    recordedBy,
  });

  investment.currentValuation = newValuation;
  investment.unrealizedPnL = Number((newValuation - investment.netInvestedAmount).toFixed(2));
  investment.accruedManagementFees = Number((investment.accruedManagementFees + mgmtFee).toFixed(2));
  investment.lastValuationDate = calculationDate;
  await investment.save();

  const ref = `VAL-${valuationRecord._id.toString().slice(-8).toUpperCase()}`;

  await InvestmentTransaction.create({
    investmentId: investment._id,
    userId: investment.userId,
    type: 'VALUATION_UPDATE',
    amount: netDelta,
    referenceNumber: ref,
    description: `Verified valuation (${returnPct}%): ${valuationSource}`,
  });

  if (grossChange !== 0) {
    await recordLedgerEntry({
      userId: investment.userId,
      transactionType: grossChange >= 0 ? 'VALUATION_GAIN' : 'VALUATION_LOSS',
      debitAccount: grossChange >= 0 ? 'PORTFOLIO_ASSET_POOL' : 'USER_INVESTMENT_VALUATION',
      creditAccount: grossChange >= 0 ? 'USER_INVESTMENT_VALUATION' : 'PORTFOLIO_ASSET_POOL',
      amount: Math.abs(grossChange),
      referenceNumber: ref,
      description: `Verified ${returnPct}% valuation update from ${valuationSource}`,
      metadata: { investmentId: investment._id, returnPct },
    });
  }

  if (mgmtFee > 0) {
    await recordLedgerEntry({
      userId: investment.userId,
      transactionType: 'MANAGEMENT_FEE',
      debitAccount: 'USER_INVESTMENT_VALUATION',
      creditAccount: 'PLATFORM_FEE_REVENUE',
      amount: mgmtFee,
      referenceNumber: `${ref}-FEE`,
      description: `Management fee deduction for plan ${plan?.name || ''}`,
      metadata: { investmentId: investment._id },
    });
  }

  await syncUserPortfolioWallet(investment.userId);

  await sendNotification({
    userId: investment.userId,
    type: 'VALUATION_UPDATE',
    title: 'Daily Portfolio Valuation Updated',
    message: `Your investment valuation is now ₹${newValuation.toLocaleString('en-IN')} (${returnPct >= 0 ? '+' : ''}${returnPct}%). Source: ${valuationSource}.`,
  });

  return valuationRecord;
}

/**
 * Mark investments whose maturityDate <= now as MATURED.
 */
async function checkAndMarkMaturedInvestments() {
  const now = new Date();
  const matured = await Investment.find({
    status: 'ACTIVE',
    maturityDate: { $lte: now },
  });

  for (const inv of matured) {
    inv.status = 'MATURED';
    await inv.save();
    await InvestmentTransaction.create({
      investmentId: inv._id,
      userId: inv.userId,
      type: 'MATURED',
      amount: inv.currentValuation,
      referenceNumber: `MAT-${inv._id.toString().slice(-8).toUpperCase()}`,
      description: 'Investment reached maturity date and is eligible for exit request',
    });
    await sendNotification({
      userId: inv.userId,
      type: 'MATURITY_REMINDER',
      title: 'Investment Matured',
      message: `Your investment of ₹${inv.principalAmount.toLocaleString('en-IN')} has matured. You can now submit an exit request.`,
    });
  }
  return matured.length;
}

module.exports = {
  syncUserPortfolioWallet,
  applyValuationToInvestment,
  checkAndMarkMaturedInvestments,
};
