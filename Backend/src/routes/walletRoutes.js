const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Deposit = require('../models/Deposit');
const PaymentConfig = require('../models/PaymentConfig');
const PaymentTransaction = require('../models/PaymentTransaction');
const FinancialLedger = require('../models/FinancialLedger');
const WithdrawalRequest = require('../models/WithdrawalRequest');
const Investment = require('../models/Investment');
const ExitRequest = require('../models/ExitRequest');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

// GET /api/wallet/payment-config - Public/user view of Admin QR code & UPI details
router.get('/payment-config', authenticate, async (req, res, next) => {
  try {
    let config = await PaymentConfig.findOne({ isActive: true }).sort({ updatedAt: -1 });
    if (!config) {
      // Default fallback QR if admin hasn't customized yet
      config = {
        upiId: 'wealthvault@upi',
        payeeName: 'WealthVault Financial Services',
        qrImageUrl:
          'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=upi://pay?pa=wealthvault@upi%26pn=WealthVault',
        instructions: 'Scan the QR code with any UPI app, pay the amount, and submit your UTR / Reference number for verification.',
      };
    }
    res.json({ config });
  } catch (err) {
    next(err);
  }
});

// GET /api/wallet/summary - returns 6 wallet balances + portfolio KPIs
router.get('/summary', authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('wallet kycStatus');
    const investments = await Investment.find({ userId: req.user._id });
    const activeCount = investments.filter((i) => i.status === 'ACTIVE').length;
    const maturedCount = investments.filter((i) => i.status === 'MATURED').length;
    const pendingExitsCount = await ExitRequest.countDocuments({ userId: req.user._id, status: 'PENDING' });

    const unrealizedProfitLoss = investments
      .filter((i) => i.status !== 'SETTLED')
      .reduce((sum, i) => sum + (i.currentValuation - i.netInvestedAmount), 0);

    res.json({
      wallet: user.wallet,
      kycStatus: user.kycStatus,
      kpis: {
        totalInvestedAmount: user.wallet.investedBalance,
        currentPortfolioValuation: user.wallet.currentValuation,
        realizedProfitLoss: user.wallet.realizedProfitLoss,
        unrealizedProfitLoss: Number(unrealizedProfitLoss.toFixed(2)),
        activeInvestments: activeCount,
        maturedInvestments: maturedCount,
        pendingExitRequests: pendingExitsCount,
        availableWithdrawalBalance: user.wallet.availableWithdrawalBalance,
        pendingWithdrawalBalance: user.wallet.pendingWithdrawalBalance,
        totalWithdrawals: user.wallet.totalWithdrawals,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/wallet/ledger
router.get('/ledger', authenticate, async (req, res, next) => {
  try {
    const entries = await FinancialLedger.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100);
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

// GET /api/wallet/deposits
router.get('/deposits', authenticate, async (req, res, next) => {
  try {
    const deposits = await Deposit.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ deposits });
  } catch (err) {
    next(err);
  }
});

// GET /api/wallet/transactions - Clean combined Deposit, Withdrawal & Ledger history
router.get('/transactions', authenticate, async (req, res, next) => {
  try {
    const [deposits, withdrawals, ledger] = await Promise.all([
      Deposit.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100),
      WithdrawalRequest.find({ userId: req.user._id })
        .populate('bankAccountId', 'bankName accountNumberMasked')
        .sort({ createdAt: -1 })
        .limit(100),
      FinancialLedger.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100),
    ]);
    res.json({ deposits, withdrawals, ledger });
  } catch (err) {
    next(err);
  }
});

// POST /api/wallet/deposit - Submit QR/UPI payment for Admin verification (Allowed WITHOUT KYC)
router.post('/deposit', authenticate, async (req, res, next) => {
  try {
    const { amount, utrNumber, screenshotUrl = '', paymentGateway = 'UPI_QR' } = req.body;
    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      return res.status(400).json({ message: 'Valid positive deposit amount is required' });
    }
    if (!utrNumber || String(utrNumber).trim().length < 4) {
      return res.status(400).json({ message: 'Valid UTR / Transaction Reference number is required' });
    }

    const ref = String(utrNumber).trim().toUpperCase();

    // Idempotency / duplicate UTR check
    const existingPayment = await PaymentTransaction.findOne({ idempotencyKey: ref });
    if (existingPayment) {
      return res.status(409).json({ message: 'This UTR / Payment Reference has already been submitted.' });
    }

    await PaymentTransaction.create({
      userId: req.user._id,
      idempotencyKey: ref,
      gateway: paymentGateway,
      purpose: 'DEPOSIT',
      amount: numericAmount,
      status: 'INITIATED',
      gatewayResponse: { utrNumber: ref, screenshotUrl },
    });

    const deposit = await Deposit.create({
      userId: req.user._id,
      amount: numericAmount,
      paymentGateway,
      paymentReference: ref,
      utrNumber: ref,
      screenshotUrl,
      status: 'PENDING',
    });

    await sendNotification({
      userId: req.user._id,
      type: 'PAYMENT_CONFIRMATION',
      title: 'Deposit Submitted for Verification',
      message: `Your QR payment of ₹${numericAmount.toLocaleString('en-IN')} (UTR: ${ref}) has been submitted. Wallet will be credited once verified.`,
    });

    res.status(201).json({
      message: 'Payment submitted! Your wallet will be credited after verification.',
      deposit,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
