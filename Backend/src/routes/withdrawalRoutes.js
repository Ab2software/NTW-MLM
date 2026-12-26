const express = require('express');
const { v4: uuidv4 } = require('uuid');
const BankAccount = require('../models/BankAccount');
const WithdrawalRequest = require('../models/WithdrawalRequest');
const User = require('../models/User');
const { authenticate, requireKycApproved } = require('../middleware/auth');
const { encrypt, maskValue } = require('../utils/crypto');
const { recordLedgerEntry } = require('../services/ledgerService');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

// GET /api/withdrawals/banks
router.get('/banks', authenticate, async (req, res, next) => {
  try {
    const banks = await BankAccount.find({ userId: req.user._id }).select('-accountNumberEncrypted').sort({ createdAt: -1 });
    res.json({ banks });
  } catch (err) {
    next(err);
  }
});

// POST /api/withdrawals/banks
router.post('/banks', authenticate, async (req, res, next) => {
  try {
    const { accountHolderName, bankName, accountNumber, ifscCode } = req.body;
    if (!accountHolderName || !bankName || !accountNumber || !ifscCode) {
      return res.status(400).json({ message: 'All bank account fields are required' });
    }
    const bank = await BankAccount.create({
      userId: req.user._id,
      accountHolderName,
      bankName,
      accountNumberEncrypted: encrypt(accountNumber),
      accountNumberMasked: maskValue(accountNumber),
      ifscCode: ifscCode.toUpperCase(),
    });
    res.status(201).json({
      message: 'Bank account added',
      bank: {
        _id: bank._id,
        accountHolderName: bank.accountHolderName,
        bankName: bank.bankName,
        accountNumberMasked: bank.accountNumberMasked,
        ifscCode: bank.ifscCode,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/withdrawals
router.get('/', authenticate, async (req, res, next) => {
  try {
    const withdrawals = await WithdrawalRequest.find({ userId: req.user._id })
      .populate('bankAccountId', 'bankName accountNumberMasked ifscCode')
      .sort({ createdAt: -1 });
    res.json({ withdrawals });
  } catch (err) {
    next(err);
  }
});

// POST /api/withdrawals - STRICTLY REQUIRES KYC APPROVED
router.post('/', authenticate, requireKycApproved, async (req, res, next) => {
  try {
    const { bankAccountId, amount } = req.body;
    const numericAmount = Number(amount);
    if (!bankAccountId || !numericAmount || numericAmount <= 0) {
      return res.status(400).json({ message: 'Valid bankAccountId and positive amount are required' });
    }

    const bank = await BankAccount.findOne({ _id: bankAccountId, userId: req.user._id });
    if (!bank) {
      return res.status(404).json({ message: 'Bank account not found' });
    }

    const user = await User.findById(req.user._id);
    if (user.wallet.availableWithdrawalBalance < numericAmount) {
      return res.status(400).json({
        message: `Insufficient Available Withdrawal Balance (₹${user.wallet.availableWithdrawalBalance})`,
      });
    }

    user.wallet.availableWithdrawalBalance = Number((user.wallet.availableWithdrawalBalance - numericAmount).toFixed(2));
    user.wallet.pendingWithdrawalBalance = Number((user.wallet.pendingWithdrawalBalance + numericAmount).toFixed(2));
    await user.save();

    const ref = `WDR-${uuidv4().slice(0, 10).toUpperCase()}`;
    const withdrawal = await WithdrawalRequest.create({
      userId: user._id,
      bankAccountId: bank._id,
      amount: numericAmount,
      status: 'PENDING',
    });

    await recordLedgerEntry({
      userId: user._id,
      transactionType: 'WITHDRAWAL_LOCK',
      debitAccount: 'USER_AVAILABLE_WITHDRAWAL',
      creditAccount: 'USER_PENDING_WITHDRAWAL',
      amount: numericAmount,
      status: 'PENDING',
      referenceNumber: ref,
      description: `Withdrawal request to ${bank.bankName} (${bank.accountNumberMasked})`,
      metadata: { withdrawalId: withdrawal._id },
    });

    await sendNotification({
      userId: user._id,
      type: 'WITHDRAWAL_STATUS',
      title: 'Withdrawal Request Submitted',
      message: `Your withdrawal request of ₹${numericAmount.toLocaleString('en-IN')} is pending admin approval.`,
    });

    res.status(201).json({
      message: 'Withdrawal request submitted',
      withdrawal,
      wallet: user.wallet,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
