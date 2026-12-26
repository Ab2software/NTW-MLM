const mongoose = require('mongoose');

const paymentTransactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    gateway: { type: String, default: 'RAZORPAY_SIM' },
    purpose: { type: String, enum: ['DEPOSIT', 'DIRECT_INVESTMENT'], required: true },
    amount: { type: Number, required: true, min: 1 },
    status: { type: String, enum: ['INITIATED', 'SUCCESS', 'FAILED'], default: 'SUCCESS' },
    gatewayResponse: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentTransaction', paymentTransactionSchema);
