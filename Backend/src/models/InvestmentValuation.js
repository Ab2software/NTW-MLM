const mongoose = require('mongoose');

const investmentValuationSchema = new mongoose.Schema(
  {
    investmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Investment', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'InvestmentPlan', required: true },
    calculationDate: { type: Date, required: true, default: Date.now },
    previousValuation: { type: Number, required: true },
    returnPct: { type: Number, required: true },
    managementFeeDeducted: { type: Number, default: 0 },
    newValuation: { type: Number, required: true, min: 0 },
    valuationSource: { type: String, required: true },
    notes: { type: String, default: '' },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InvestmentValuation', investmentValuationSchema);
