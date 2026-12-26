const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Investment = require('../models/Investment');
const InvestmentPlan = require('../models/InvestmentPlan');
const InvestmentValuation = require('../models/InvestmentValuation');
const InvestmentTransaction = require('../models/InvestmentTransaction');
const ExitRequest = require('../models/ExitRequest');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { recordLedgerEntry } = require('../services/ledgerService');
const { sendNotification } = require('../services/notificationService');
const { syncUserPortfolioWallet } = require('../services/valuationService');

const router = express.Router();

// GET /api/investments
router.get('/', authenticate, async (req, res, next) => {
  try {
    const investments = await Investment.find({ userId: req.user._id })
      .populate('planId', 'name category riskLevel durationDays managementFeePct exitFeePct')
      .sort({ createdAt: -1 });
    res.json({ investments });
  } catch (err) {
    next(err);
  }
});

// GET /api/investments/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const investment = await Investment.findOne({ _id: req.params.id, userId: req.user._id }).populate('planId');
    if (!investment) {
      return res.status(404).json({ message: 'Investment not found' });
    }
    const valuations = await InvestmentValuation.find({ investmentId: investment._id }).sort({ calculationDate: 1 });
    const transactions = await InvestmentTransaction.find({ investmentId: investment._id }).sort({ createdAt: -1 });
    const exitRequest = await ExitRequest.findOne({ investmentId: investment._id });
    res.json({ investment, valuations, transactions, exitRequest });
  } catch (err) {
    next(err);
  }
});

// POST /api/investments - Allowed WITHOUT KYC (uses Deposit Balance)
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { planId, amount } = req.body;
    const principalAmount = Number(amount);
    if (!planId || !principalAmount || principalAmount <= 0) {
      return res.status(400).json({ message: 'Valid planId and positive amount are required' });
    }

    const plan = await InvestmentPlan.findById(planId);
    if (!plan || plan.status !== 'ACTIVE') {
      return res.status(400).json({ message: 'Selected investment plan is not active' });
    }
    if (principalAmount < plan.minInvestment || principalAmount > plan.maxInvestment) {
      return res.status(400).json({
        message: `Investment amount must be between ₹${plan.minInvestment} and ₹${plan.maxInvestment}`,
      });
    }

    const user = await User.findById(req.user._id);
    if (user.wallet.depositBalance < principalAmount) {
      return res.status(400).json({
        message: 'Insufficient Deposit Balance. Please deposit funds first.',
      });
    }

    const transactionFee = Number(((principalAmount * (plan.transactionFeePct || 0)) / 100).toFixed(2));
    const netInvestedAmount = Number((principalAmount - transactionFee).toFixed(2));

    const startDate = new Date();
    const maturityDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const ref = `INV-${uuidv4().slice(0, 10).toUpperCase()}`;

    // Deduct from deposit balance atomically
    user.wallet.depositBalance = Number((user.wallet.depositBalance - principalAmount).toFixed(2));
    await user.save();

    const investment = await Investment.create({
      userId: user._id,
      planId: plan._id,
      principalAmount,
      transactionFee,
      netInvestedAmount,
      currentValuation: netInvestedAmount,
      unrealizedPnL: 0,
      startDate,
      maturityDate,
      status: 'ACTIVE',
      paymentReference: ref,
    });

    await InvestmentTransaction.create({
      investmentId: investment._id,
      userId: user._id,
      type: 'INVEST',
      amount: netInvestedAmount,
      referenceNumber: ref,
      description: `Invested in ${plan.name} for ${plan.durationDays} days`,
    });

    await recordLedgerEntry({
      userId: user._id,
      transactionType: 'INVESTMENT_ALLOCATION',
      debitAccount: 'USER_DEPOSIT_WALLET',
      creditAccount: 'USER_INVESTED_PORTFOLIO',
      amount: netInvestedAmount,
      referenceNumber: ref,
      description: `Allocated ₹${netInvestedAmount} to ${plan.name}`,
      metadata: { investmentId: investment._id, planId: plan._id },
    });

    if (transactionFee > 0) {
      await recordLedgerEntry({
        userId: user._id,
        transactionType: 'TRANSACTION_FEE',
        debitAccount: 'USER_DEPOSIT_WALLET',
        creditAccount: 'PLATFORM_FEE_REVENUE',
        amount: transactionFee,
        referenceNumber: `${ref}-FEE`,
        description: `Transaction fee (${plan.transactionFeePct}%) for ${plan.name}`,
        metadata: { investmentId: investment._id },
      });
    }

    await syncUserPortfolioWallet(user._id);

    await sendNotification({
      userId: user._id,
      type: 'INVESTMENT_CONFIRMATION',
      title: 'Investment Confirmed',
      message: `Your investment of ₹${principalAmount.toLocaleString('en-IN')} in ${plan.name} is active. Maturity: ${maturityDate.toDateString()}.`,
    });

    res.status(201).json({ message: 'Investment created successfully', investment });
  } catch (err) {
    next(err);
  }
});

// POST /api/investments/:id/exit - Request exit for matured investment
router.post('/:id/exit', authenticate, async (req, res, next) => {
  try {
    const investment = await Investment.findOne({ _id: req.params.id, userId: req.user._id });
    if (!investment) {
      return res.status(404).json({ message: 'Investment not found' });
    }

    if (investment.status === 'ACTIVE' && investment.maturityDate <= new Date()) {
      investment.status = 'MATURED';
      await investment.save();
    }

    if (investment.status !== 'MATURED') {
      return res.status(400).json({
        message: `Exit can only be requested for MATURED investments (current status: ${investment.status})`,
      });
    }

    const existing = await ExitRequest.findOne({ investmentId: investment._id });
    if (existing) {
      return res.status(409).json({ message: 'Exit request already submitted for this investment' });
    }

    const exitRequest = await ExitRequest.create({
      investmentId: investment._id,
      userId: req.user._id,
      valuationAtRequest: investment.currentValuation,
      status: 'PENDING',
    });

    investment.status = 'EXIT_REQUESTED';
    await investment.save();

    await sendNotification({
      userId: req.user._id,
      type: 'EXIT_CONFIRMATION',
      title: 'Exit Request Submitted',
      message: `Exit request for ₹${investment.currentValuation.toLocaleString('en-IN')} has been submitted for admin review.`,
    });

    res.status(201).json({ message: 'Exit request submitted', exitRequest });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
