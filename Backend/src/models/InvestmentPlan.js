const mongoose = require('mongoose');

const investmentPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    minInvestment: { type: Number, required: true, min: 1 },
    maxInvestment: { type: Number, required: true },
    durationDays: { type: Number, required: true, min: 1 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date, default: null },
    category: { type: String, default: 'Balanced Portfolio' },
    riskLevel: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
    managementFeePct: { type: Number, default: 1.0, min: 0 },
    transactionFeePct: { type: Number, default: 0.5, min: 0 },
    exitFeePct: { type: Number, default: 0.5, min: 0 },
    status: { type: String, enum: ['DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED'], default: 'ACTIVE' },
    eligibilityRules: { type: String, default: 'Open to all registered users. KYC required at withdrawal.' },
    legalReviewed: { type: Boolean, default: true },
    disclaimer: {
      type: String,
      default: 'Returns are subject to actual verified business performance and market risk. No guaranteed returns.',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InvestmentPlan', investmentPlanSchema);
