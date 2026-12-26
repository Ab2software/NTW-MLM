const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    exitRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ExitRequest', required: true, unique: true },
    investmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investment', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    statementNumber: { type: String, required: true, unique: true },
    principalAmount: { type: Number, required: true },
    grossValuation: { type: Number, required: true },
    exitFee: { type: Number, default: 0 },
    netSettlementAmount: { type: Number, required: true },
    realizedPnL: { type: Number, required: true },
    settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    settledAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settlement', settlementSchema);
