const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const walletSchema = new mongoose.Schema(
  {
    depositBalance: { type: Number, default: 0, min: 0 },
    investedBalance: { type: Number, default: 0, min: 0 },
    currentValuation: { type: Number, default: 0, min: 0 },
    realizedProfitLoss: { type: Number, default: 0 },
    availableWithdrawalBalance: { type: Number, default: 0, min: 0 },
    pendingWithdrawalBalance: { type: Number, default: 0, min: 0 },
    totalWithdrawals: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' },
    status: {
      type: String,
      enum: ['ACTIVE', 'TEMPORARY_BLOCKED', 'PERMANENT_BLOCKED'],
      default: 'ACTIVE',
    },
    blockReason: { type: String, default: '' },
    blockedUntil: { type: Date, default: null },
    isOtpVerified: { type: Boolean, default: false },
    otpCode: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    kycStatus: {
      type: String,
      enum: ['NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NOT_SUBMITTED',
    },
    wallet: { type: walletSchema, default: () => ({}) },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.passwordHash);
};

module.exports = mongoose.model('User', userSchema);
