const mongoose = require('mongoose');

const paymentConfigSchema = new mongoose.Schema(
  {
    upiId: { type: String, required: true, trim: true },
    payeeName: { type: String, required: true, trim: true },
    qrImageUrl: { type: String, required: true },
    instructions: {
      type: String,
      default: 'Scan the QR code with any UPI app, complete the payment, and enter your 12-digit UTR number below.',
    },
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PaymentConfig', paymentConfigSchema);
