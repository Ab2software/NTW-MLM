const mongoose = require('mongoose');

const investmentTransactionSchema = new mongoose.Schema(
  {
    investmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investment', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: ['INVEST', 'TRANSACTION_FEE', 'MANAGEMENT_FEE', 'VALUATION_UPDATE', 'MATURED', 'SETTLEMENT'],
      required: true,
    },
    amount: { type: Number, required: true },
    referenceNumber: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InvestmentTransaction', investmentTransactionSchema);
