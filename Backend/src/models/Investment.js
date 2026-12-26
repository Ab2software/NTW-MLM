const mongoose = require('mongoose');

const investmentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'InvestmentPlan', required: true },
    principalAmount: { type: Number, required: true, min: 1 },
    transactionFee: { type: Number, default: 0, min: 0 },
    netInvestedAmount: { type: Number, required: true, min: 1 },
    currentValuation: { type: Number, required: true, min: 0 },
    unrealizedPnL: { type: Number, default: 0 },
    realizedPnL: { type: Number, default: 0 },
    accruedManagementFees: { type: Number, default: 0 },
    startDate: { type: Date, default: Date.now },
    maturityDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ['ACTIVE', 'MATURED', 'EXIT_REQUESTED', 'SETTLED'],
      default: 'ACTIVE',
      index: true,
    },
    lastValuationDate: { type: Date, default: Date.now },
    paymentReference: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Investment', investmentSchema);
