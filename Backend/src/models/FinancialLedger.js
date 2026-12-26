const mongoose = require('mongoose');

const financialLedgerSchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    transactionType: {
      type: String,
      enum: [
        'DEPOSIT',
        'INVESTMENT_ALLOCATION',
        'TRANSACTION_FEE',
        'MANAGEMENT_FEE',
        'VALUATION_GAIN',
        'VALUATION_LOSS',
        'SETTLEMENT_CREDIT',
        'EXIT_FEE',
        'WITHDRAWAL_LOCK',
        'WITHDRAWAL_PROCESSED',
        'WITHDRAWAL_REVERSAL',
      ],
      required: true,
    },
    debitAccount: { type: String, required: true },
    creditAccount: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['COMPLETED', 'PENDING', 'REVERSED', 'FAILED'], default: 'COMPLETED' },
    referenceNumber: { type: String, required: true, index: true },
    description: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FinancialLedger', financialLedgerSchema);
