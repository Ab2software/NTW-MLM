const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    channel: { type: String, enum: ['IN_APP', 'EMAIL', 'SMS', 'PUSH'], default: 'IN_APP' },
    type: {
      type: String,
      enum: [
        'REGISTRATION',
        'KYC_STATUS',
        'PAYMENT_CONFIRMATION',
        'INVESTMENT_CONFIRMATION',
        'VALUATION_UPDATE',
        'MATURITY_REMINDER',
        'EXIT_CONFIRMATION',
        'WITHDRAWAL_STATUS',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
