const express = require('express');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const KycDocument = require('../models/KycDocument');
const InvestmentPlan = require('../models/InvestmentPlan');
const Investment = require('../models/Investment');
const InvestmentTransaction = require('../models/InvestmentTransaction');
const ExitRequest = require('../models/ExitRequest');
const Settlement = require('../models/Settlement');
const Deposit = require('../models/Deposit');
const PaymentConfig = require('../models/PaymentConfig');
const PaymentTransaction = require('../models/PaymentTransaction');
const WithdrawalRequest = require('../models/WithdrawalRequest');
const FinancialLedger = require('../models/FinancialLedger');
const AdminActivityLog = require('../models/AdminActivityLog');
const { authenticate, requireRole } = require('../middleware/auth');
const { recordLedgerEntry, recordAdminLog } = require('../services/ledgerService');
const { sendNotification } = require('../services/notificationService');
const {
  applyValuationToInvestment,
  checkAndMarkMaturedInvestments,
  syncUserPortfolioWallet,
} = require('../services/valuationService');

const router = express.Router();

// All admin routes require authenticated ADMIN
router.use(authenticate, requireRole('ADMIN'));

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const [
      totalUsers,
      verifiedUsers,
      totalInvestmentsCount,
      activeInvestments,
      pendingExits,
      pendingWithdrawals,
      settlements,
      deposits,
    ] = await Promise.all([
      User.countDocuments({ role: 'USER' }),
      User.countDocuments({ role: 'USER', kycStatus: 'APPROVED' }),
      Investment.countDocuments(),
      Investment.find({ status: { $in: ['ACTIVE', 'MATURED', 'EXIT_REQUESTED'] } }),
      ExitRequest.countDocuments({ status: 'PENDING' }),
      WithdrawalRequest.countDocuments({ status: { $in: ['PENDING', 'APPROVED'] } }),
      Settlement.find(),
      Deposit.find({ status: 'VERIFIED' }),
    ]);

    const activeInvestmentAmount = activeInvestments.reduce((s, i) => s + i.netInvestedAmount, 0);
    const currentPortfolioValuation = activeInvestments.reduce((s, i) => s + i.currentValuation, 0);
    const realizedProfitLoss = settlements.reduce((s, st) => s + st.realizedPnL, 0);
    const totalDeposits = deposits.reduce((s, d) => s + d.amount, 0);

    res.json({
      kpis: {
        totalUsers,
        verifiedUsers,
        totalInvestments: totalInvestmentsCount,
        activeInvestmentAmount: Number(activeInvestmentAmount.toFixed(2)),
        currentPortfolioValuation: Number(currentPortfolioValuation.toFixed(2)),
        realizedProfitLoss: Number(realizedProfitLoss.toFixed(2)),
        pendingExitRequests: pendingExits,
        pendingWithdrawals,
        totalDeposits: Number(totalDeposits.toFixed(2)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find({ role: 'USER' }).select('-passwordHash -otpCode').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users/:id - Full user profile, KYC, wallet, investments, deposits, withdrawals & ledger
router.get('/users/:id', async (req, res, next) => {
  try {
    const UserProfile = require('../models/UserProfile');
    const user = await User.findById(req.params.id).select('-passwordHash -otpCode');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const [profile, kycDocuments, investments, deposits, withdrawals, ledger] = await Promise.all([
      UserProfile.findOne({ userId: user._id }),
      KycDocument.find({ userId: user._id }).sort({ createdAt: -1 }),
      Investment.find({ userId: user._id }).populate('planId', 'name durationDays riskLevel').sort({ createdAt: -1 }),
      Deposit.find({ userId: user._id }).sort({ createdAt: -1 }),
      WithdrawalRequest.find({ userId: user._id })
        .populate('bankAccountId', 'bankName accountNumberMasked ifscCode')
        .sort({ createdAt: -1 }),
      FinancialLedger.find({ userId: user._id }).sort({ createdAt: -1 }).limit(100),
    ]);

    res.json({ user, profile, kycDocuments, investments, deposits, withdrawals, ledger });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/status - ACTIVE, TEMPORARY_BLOCKED, or PERMANENT_BLOCKED
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const { status, blockReason = '', durationDays = 0 } = req.body;
    if (!['ACTIVE', 'TEMPORARY_BLOCKED', 'PERMANENT_BLOCKED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    const update = {
      status,
      blockReason: status === 'ACTIVE' ? '' : blockReason,
      blockedUntil:
        status === 'TEMPORARY_BLOCKED' && Number(durationDays) > 0
          ? new Date(Date.now() + Number(durationDays) * 24 * 60 * 60 * 1000)
          : null,
    };
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('-passwordHash -otpCode');
    await recordAdminLog({
      adminId: req.user._id,
      action: `USER_STATUS_${status}`,
      targetType: 'User',
      targetId: req.params.id,
      details: { blockReason, durationDays },
      ipAddress: req.ip,
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/kyc
router.get('/kyc', async (req, res, next) => {
  try {
    const documents = await KycDocument.find()
      .populate('userId', 'name email phone kycStatus')
      .sort({ createdAt: -1 });
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/kyc/:id
router.patch('/kyc/:id', async (req, res, next) => {
  try {
    const { status, rejectionReason = '' } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
    }
    const doc = await KycDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'KYC document not found' });

    doc.status = status;
    doc.rejectionReason = status === 'REJECTED' ? rejectionReason : '';
    doc.reviewedBy = req.user._id;
    doc.reviewedAt = new Date();
    await doc.save();

    await User.findByIdAndUpdate(doc.userId, { kycStatus: status });

    await recordAdminLog({
      adminId: req.user._id,
      action: `KYC_${status}`,
      targetType: 'KycDocument',
      targetId: doc._id,
      details: { userId: doc.userId, rejectionReason },
      ipAddress: req.ip,
    });

    await sendNotification({
      userId: doc.userId,
      type: 'KYC_STATUS',
      title: `KYC ${status}`,
      message:
        status === 'APPROVED'
          ? 'Your KYC has been approved. You can now submit withdrawal requests.'
          : `Your KYC was rejected: ${rejectionReason || 'Please re-submit valid documents.'}`,
    });

    res.json({ message: `KYC ${status.toLowerCase()}`, document: doc });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/plans
router.get('/plans', async (req, res, next) => {
  try {
    const plans = await InvestmentPlan.find().sort({ createdAt: -1 });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/plans
router.post('/plans', async (req, res, next) => {
  try {
    const plan = await InvestmentPlan.create(req.body);
    await recordAdminLog({
      adminId: req.user._id,
      action: 'CREATE_PLAN',
      targetType: 'InvestmentPlan',
      targetId: plan._id,
      details: { name: plan.name },
      ipAddress: req.ip,
    });
    res.status(201).json({ plan });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/plans/:id
router.put('/plans/:id', async (req, res, next) => {
  try {
    const plan = await InvestmentPlan.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    await recordAdminLog({
      adminId: req.user._id,
      action: 'UPDATE_PLAN',
      targetType: 'InvestmentPlan',
      targetId: plan._id,
      ipAddress: req.ip,
    });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/plans/:id/status
router.patch('/plans/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const plan = await InvestmentPlan.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!plan) return res.status(404).json({ message: 'Plan not found' });
    await recordAdminLog({
      adminId: req.user._id,
      action: `PLAN_STATUS_${status}`,
      targetType: 'InvestmentPlan',
      targetId: plan._id,
      ipAddress: req.ip,
    });
    res.json({ plan });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/investments
router.get('/investments', async (req, res, next) => {
  try {
    const investments = await Investment.find()
      .populate('userId', 'name email')
      .populate('planId', 'name durationDays riskLevel')
      .sort({ createdAt: -1 });
    res.json({ investments });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/valuations - Record verified daily valuation for a plan or single investment
router.post('/valuations', async (req, res, next) => {
  try {
    const { planId, investmentId, returnPct, valuationSource, notes = '', applyDailyMgmtFee = true } = req.body;
    const numericReturn = Number(returnPct);
    if (Number.isNaN(numericReturn) || !valuationSource) {
      return res.status(400).json({ message: 'Numeric returnPct and valuationSource are required' });
    }

    let targets = [];
    if (investmentId) {
      const inv = await Investment.findById(investmentId);
      if (!inv || inv.status === 'SETTLED') {
        return res.status(404).json({ message: 'Active/matured investment not found' });
      }
      targets = [inv];
    } else if (planId) {
      targets = await Investment.find({ planId, status: { $in: ['ACTIVE', 'MATURED'] } });
    } else {
      return res.status(400).json({ message: 'Provide either planId or investmentId' });
    }

    const records = [];
    for (const inv of targets) {
      const rec = await applyValuationToInvestment({
        investment: inv,
        returnPct: numericReturn,
        valuationSource,
        notes,
        recordedBy: req.user._id,
        applyDailyMgmtFee,
      });
      records.push(rec);
    }

    await recordAdminLog({
      adminId: req.user._id,
      action: 'RECORD_VALUATION',
      targetType: investmentId ? 'Investment' : 'InvestmentPlan',
      targetId: investmentId || planId,
      details: { returnPct: numericReturn, valuationSource, affectedCount: records.length },
      ipAddress: req.ip,
    });

    res.status(201).json({
      message: `Valuation recorded for ${records.length} investment(s)`,
      count: records.length,
      records,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/investments/check-maturity
router.post('/investments/check-maturity', async (req, res, next) => {
  try {
    const count = await checkAndMarkMaturedInvestments();
    res.json({ message: `Marked ${count} investment(s) as MATURED`, count });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/exits
router.get('/exits', async (req, res, next) => {
  try {
    const exits = await ExitRequest.find()
      .populate('userId', 'name email')
      .populate({
        path: 'investmentId',
        populate: { path: 'planId', select: 'name exitFeePct' },
      })
      .sort({ createdAt: -1 });
    const settlements = await Settlement.find().sort({ settledAt: -1 });
    res.json({ exits, settlements });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/exits/:id - Approve or reject exit request & generate settlement
router.patch('/exits/:id', async (req, res, next) => {
  try {
    const { status, reviewNotes = '' } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be APPROVED or REJECTED' });
    }

    const exitReq = await ExitRequest.findById(req.params.id);
    if (!exitReq || exitReq.status !== 'PENDING') {
      return res.status(404).json({ message: 'Pending exit request not found' });
    }

    const investment = await Investment.findById(exitReq.investmentId).populate('planId');
    if (!investment) return res.status(404).json({ message: 'Investment not found' });

    exitReq.status = status;
    exitReq.reviewedBy = req.user._id;
    exitReq.reviewedAt = new Date();
    exitReq.reviewNotes = reviewNotes;
    await exitReq.save();

    if (status === 'REJECTED') {
      investment.status = 'MATURED';
      await investment.save();
      await sendNotification({
        userId: exitReq.userId,
        type: 'EXIT_CONFIRMATION',
        title: 'Exit Request Rejected',
        message: `Your exit request was rejected: ${reviewNotes || 'Contact support.'}`,
      });
      return res.json({ message: 'Exit request rejected', exitRequest: exitReq });
    }

    // APPROVED -> Calculate settlement from verified currentValuation
    const grossValuation = investment.currentValuation;
    const exitFeePct = investment.planId?.exitFeePct || 0;
    const exitFee = Number(((grossValuation * exitFeePct) / 100).toFixed(2));
    const netSettlementAmount = Math.max(0, Number((grossValuation - exitFee).toFixed(2)));
    const realizedPnL = Number((netSettlementAmount - investment.principalAmount).toFixed(2));
    const statementNumber = `STL-${uuidv4().slice(0, 10).toUpperCase()}`;

    const settlement = await Settlement.create({
      exitRequestId: exitReq._id,
      investmentId: investment._id,
      userId: investment.userId,
      statementNumber,
      principalAmount: investment.principalAmount,
      grossValuation,
      exitFee,
      netSettlementAmount,
      realizedPnL,
      settledBy: req.user._id,
    });

    investment.status = 'SETTLED';
    investment.realizedPnL = realizedPnL;
    investment.unrealizedPnL = 0;
    await investment.save();

    await User.findByIdAndUpdate(investment.userId, {
      $inc: {
        'wallet.availableWithdrawalBalance': netSettlementAmount,
        'wallet.realizedProfitLoss': realizedPnL,
      },
    });
    await syncUserPortfolioWallet(investment.userId);

    await InvestmentTransaction.create({
      investmentId: investment._id,
      userId: investment.userId,
      type: 'SETTLEMENT',
      amount: netSettlementAmount,
      referenceNumber: statementNumber,
      description: `Settled ₹${netSettlementAmount} (Exit fee: ₹${exitFee})`,
    });

    await recordLedgerEntry({
      userId: investment.userId,
      transactionType: 'SETTLEMENT_CREDIT',
      debitAccount: 'USER_INVESTMENT_VALUATION',
      creditAccount: 'USER_AVAILABLE_WITHDRAWAL',
      amount: netSettlementAmount,
      referenceNumber: statementNumber,
      description: `Settlement ${statementNumber} credited to Available Withdrawal Balance`,
      metadata: { settlementId: settlement._id, realizedPnL },
    });

    if (exitFee > 0) {
      await recordLedgerEntry({
        userId: investment.userId,
        transactionType: 'EXIT_FEE',
        debitAccount: 'USER_INVESTMENT_VALUATION',
        creditAccount: 'PLATFORM_FEE_REVENUE',
        amount: exitFee,
        referenceNumber: `${statementNumber}-FEE`,
        description: `Exit fee (${exitFeePct}%)`,
      });
    }

    await recordAdminLog({
      adminId: req.user._id,
      action: 'APPROVE_EXIT_SETTLEMENT',
      targetType: 'Settlement',
      targetId: settlement._id,
      details: { netSettlementAmount, realizedPnL, statementNumber },
      ipAddress: req.ip,
    });

    await sendNotification({
      userId: investment.userId,
      type: 'EXIT_CONFIRMATION',
      title: 'Investment Settled',
      message: `Settlement ${statementNumber}: ₹${netSettlementAmount.toLocaleString('en-IN')} moved to your Available Withdrawal Balance.`,
    });

    res.json({ message: 'Exit approved and settled', exitRequest: exitReq, settlement });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/payment-config
router.get('/payment-config', async (req, res, next) => {
  try {
    const config = await PaymentConfig.findOne({ isActive: true }).sort({ updatedAt: -1 });
    res.json({ config });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/payment-config - Set/Update QR Code & UPI details
router.put('/payment-config', async (req, res, next) => {
  try {
    const { upiId, payeeName, qrImageUrl, instructions } = req.body;
    if (!upiId || !payeeName || !qrImageUrl) {
      return res.status(400).json({ message: 'UPI ID, Payee Name, and QR Image URL are required' });
    }
    await PaymentConfig.updateMany({ isActive: true }, { isActive: false });
    const config = await PaymentConfig.create({
      upiId,
      payeeName,
      qrImageUrl,
      instructions:
        instructions ||
        'Scan the QR code with any UPI app, pay the amount, and submit your UTR / Reference number for verification.',
      isActive: true,
      updatedBy: req.user._id,
    });
    await recordAdminLog({
      adminId: req.user._id,
      action: 'UPDATE_PAYMENT_QR',
      targetType: 'PaymentConfig',
      targetId: config._id,
      details: { upiId, payeeName },
      ipAddress: req.ip,
    });
    res.json({ message: 'QR Payment configuration updated', config });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/deposits
router.get('/deposits', async (req, res, next) => {
  try {
    const deposits = await Deposit.find().populate('userId', 'name email').sort({ createdAt: -1 });
    res.json({ deposits });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/deposits/:id - Verify or Reject QR deposit
router.patch('/deposits/:id', async (req, res, next) => {
  try {
    const { status, rejectionReason = '' } = req.body;
    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ message: 'Status must be VERIFIED or REJECTED' });
    }
    const deposit = await Deposit.findById(req.params.id);
    if (!deposit) return res.status(404).json({ message: 'Deposit not found' });
    if (deposit.status !== 'PENDING') {
      return res.status(400).json({ message: `Deposit is already ${deposit.status}` });
    }

    deposit.status = status;
    deposit.verifiedBy = req.user._id;
    deposit.verifiedAt = new Date();
    deposit.rejectionReason = status === 'REJECTED' ? rejectionReason : '';
    await deposit.save();

    await PaymentTransaction.findOneAndUpdate(
      { idempotencyKey: deposit.paymentReference },
      { status: status === 'VERIFIED' ? 'SUCCESS' : 'FAILED' }
    );

    if (status === 'VERIFIED') {
      await User.findByIdAndUpdate(deposit.userId, {
        $inc: { 'wallet.depositBalance': deposit.amount },
      });

      await recordLedgerEntry({
        userId: deposit.userId,
        transactionType: 'DEPOSIT',
        debitAccount: 'PAYMENT_GATEWAY_CLEARING',
        creditAccount: 'USER_DEPOSIT_WALLET',
        amount: deposit.amount,
        referenceNumber: deposit.paymentReference,
        description: `Verified QR/UPI Deposit (UTR: ${deposit.utrNumber || deposit.paymentReference})`,
        metadata: { depositId: deposit._id },
      });
    }

    await recordAdminLog({
      adminId: req.user._id,
      action: `DEPOSIT_${status}`,
      targetType: 'Deposit',
      targetId: deposit._id,
      details: { amount: deposit.amount, utr: deposit.paymentReference, rejectionReason },
      ipAddress: req.ip,
    });

    await sendNotification({
      userId: deposit.userId,
      type: 'PAYMENT_CONFIRMATION',
      title: status === 'VERIFIED' ? 'Deposit Verified & Credited' : 'Deposit Rejected',
      message:
        status === 'VERIFIED'
          ? `₹${deposit.amount.toLocaleString('en-IN')} (UTR: ${deposit.paymentReference}) has been verified and added to your Deposit Wallet.`
          : `Your deposit of ₹${deposit.amount.toLocaleString('en-IN')} (UTR: ${deposit.paymentReference}) was rejected: ${rejectionReason || 'UTR not matched'}.`,
    });

    res.json({ message: `Deposit ${status.toLowerCase()}`, deposit });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/withdrawals
router.get('/withdrawals', async (req, res, next) => {
  try {
    const withdrawals = await WithdrawalRequest.find()
      .populate('userId', 'name email kycStatus')
      .populate('bankAccountId', 'accountHolderName bankName accountNumberMasked ifscCode')
      .sort({ createdAt: -1 });
    res.json({ withdrawals });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/withdrawals/:id - Approve, Reject, or Process payout
router.patch('/withdrawals/:id', async (req, res, next) => {
  try {
    const { status, rejectionReason = '', payoutReference = '' } = req.body;
    if (!['APPROVED', 'REJECTED', 'PROCESSED'].includes(status)) {
      return res.status(400).json({ message: 'Invalid withdrawal status' });
    }

    const wdr = await WithdrawalRequest.findById(req.params.id);
    if (!wdr) return res.status(404).json({ message: 'Withdrawal request not found' });

    if (wdr.status === 'PROCESSED' || wdr.status === 'REJECTED') {
      return res.status(400).json({ message: `Withdrawal is already ${wdr.status}` });
    }

    const user = await User.findById(wdr.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (status === 'APPROVED') {
      wdr.status = 'APPROVED';
      wdr.processedBy = req.user._id;
      await wdr.save();
    } else if (status === 'REJECTED') {
      wdr.status = 'REJECTED';
      wdr.rejectionReason = rejectionReason;
      wdr.processedBy = req.user._id;
      wdr.processedAt = new Date();
      await wdr.save();

      user.wallet.pendingWithdrawalBalance = Math.max(0, Number((user.wallet.pendingWithdrawalBalance - wdr.amount).toFixed(2)));
      user.wallet.availableWithdrawalBalance = Number((user.wallet.availableWithdrawalBalance + wdr.amount).toFixed(2));
      await user.save();

      await recordLedgerEntry({
        userId: user._id,
        transactionType: 'WITHDRAWAL_REVERSAL',
        debitAccount: 'USER_PENDING_WITHDRAWAL',
        creditAccount: 'USER_AVAILABLE_WITHDRAWAL',
        amount: wdr.amount,
        referenceNumber: `REV-${wdr._id.toString().slice(-8).toUpperCase()}`,
        description: `Withdrawal rejected: ${rejectionReason}`,
      });
    } else if (status === 'PROCESSED') {
      const ref = payoutReference || `UTR-${uuidv4().slice(0, 10).toUpperCase()}`;
      wdr.status = 'PROCESSED';
      wdr.payoutReference = ref;
      wdr.processedBy = req.user._id;
      wdr.processedAt = new Date();
      await wdr.save();

      user.wallet.pendingWithdrawalBalance = Math.max(0, Number((user.wallet.pendingWithdrawalBalance - wdr.amount).toFixed(2)));
      user.wallet.totalWithdrawals = Number((user.wallet.totalWithdrawals + wdr.amount).toFixed(2));
      await user.save();

      await recordLedgerEntry({
        userId: user._id,
        transactionType: 'WITHDRAWAL_PROCESSED',
        debitAccount: 'USER_PENDING_WITHDRAWAL',
        creditAccount: 'BANK_PAYOUT_CLEARING',
        amount: wdr.amount,
        referenceNumber: ref,
        description: `Withdrawal payout processed (UTR: ${ref})`,
      });
    }

    await recordAdminLog({
      adminId: req.user._id,
      action: `WITHDRAWAL_${status}`,
      targetType: 'WithdrawalRequest',
      targetId: wdr._id,
      details: { amount: wdr.amount, rejectionReason, payoutReference: wdr.payoutReference },
      ipAddress: req.ip,
    });

    await sendNotification({
      userId: user._id,
      type: 'WITHDRAWAL_STATUS',
      title: `Withdrawal ${status}`,
      message:
        status === 'PROCESSED'
          ? `Your withdrawal of ₹${wdr.amount.toLocaleString('en-IN')} has been paid (Ref: ${wdr.payoutReference}).`
          : status === 'REJECTED'
          ? `Your withdrawal of ₹${wdr.amount.toLocaleString('en-IN')} was rejected: ${rejectionReason}. Funds returned to Available Balance.`
          : `Your withdrawal of ₹${wdr.amount.toLocaleString('en-IN')} has been approved and queued for payout.`,
    });

    res.json({ message: `Withdrawal ${status.toLowerCase()}`, withdrawal: wdr });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/withdrawals/export - CSV payout report
router.get('/withdrawals/export', async (req, res, next) => {
  try {
    const withdrawals = await WithdrawalRequest.find()
      .populate('userId', 'name email')
      .populate('bankAccountId', 'accountHolderName bankName accountNumberMasked ifscCode')
      .sort({ createdAt: -1 });

    const header = 'ID,User,Email,Amount,Status,Bank,Account,IFSC,PayoutRef,Date\n';
    const rows = withdrawals
      .map((w) =>
        [
          w._id,
          `"${w.userId?.name || ''}"`,
          w.userId?.email || '',
          w.amount,
          w.status,
          `"${w.bankAccountId?.bankName || ''}"`,
          w.bankAccountId?.accountNumberMasked || '',
          w.bankAccountId?.ifscCode || '',
          w.payoutReference || '',
          w.createdAt.toISOString(),
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="payout-report.csv"');
    res.send(header + rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/ledger
router.get('/ledger', async (req, res, next) => {
  try {
    const entries = await FinancialLedger.find()
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/audit-logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const logs = await AdminActivityLog.find()
      .populate('adminId', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
