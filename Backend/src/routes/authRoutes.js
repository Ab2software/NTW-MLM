const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const { authenticate } = require('../middleware/auth');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'Name, email, phone, and password are required' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      passwordHash,
      otpCode,
      otpExpiresAt,
      isOtpVerified: false,
    });

    await UserProfile.create({ userId: user._id });

    await sendNotification({
      userId: user._id,
      type: 'REGISTRATION',
      title: 'Welcome to WealthVault',
      message: `Your account has been created. Please verify your OTP (${otpCode}) to activate full access.`,
      channels: ['IN_APP', 'EMAIL', 'SMS'],
    });

    res.status(201).json({
      message: 'Registration successful. Please verify OTP.',
      email: user.email,
      devOtp: process.env.NODE_ENV !== 'production' ? otpCode : undefined,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (user.isOtpVerified) {
      const token = signToken(user);
      return res.json({ message: 'Already verified', token });
    }
    if (!user.otpCode || user.otpCode !== String(otp) || (user.otpExpiresAt && user.otpExpiresAt < new Date())) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.isOtpVerified = true;
    user.otpCode = null;
    user.otpExpiresAt = null;
    await user.save();

    const token = signToken(user);
    res.json({
      message: 'OTP verified successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        kycStatus: user.kycStatus,
        wallet: user.wallet,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (user.status === 'TEMPORARY_BLOCKED' && user.blockedUntil && user.blockedUntil <= new Date()) {
      user.status = 'ACTIVE';
      user.blockReason = '';
      user.blockedUntil = null;
      await user.save();
    }
    if (user.status === 'PERMANENT_BLOCKED') {
      return res.status(403).json({
        message: `Account is permanently blocked. ${user.blockReason ? `Reason: ${user.blockReason}` : ''}`,
      });
    }
    if (user.status === 'TEMPORARY_BLOCKED') {
      const until = user.blockedUntil ? ` until ${new Date(user.blockedUntil).toLocaleString()}` : '';
      return res.status(403).json({
        message: `Account is temporarily blocked${until}. ${user.blockReason ? `Reason: ${user.blockReason}` : ''}`,
      });
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isOtpVerified: user.isOtpVerified,
        kycStatus: user.kycStatus,
        wallet: user.wallet,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const profile = await UserProfile.findOne({ userId: req.user._id });
    res.json({ user: req.user, profile });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, phone, dateOfBirth, address, city, state, postalCode, nomineeName, nomineeRelation } = req.body;
    if (name || phone) {
      await User.findByIdAndUpdate(req.user._id, {
        ...(name ? { name } : {}),
        ...(phone ? { phone } : {}),
      });
    }
    const profile = await UserProfile.findOneAndUpdate(
      { userId: req.user._id },
      { dateOfBirth, address, city, state, postalCode, nomineeName, nomineeRelation },
      { new: true, upsert: true }
    );
    const updatedUser = await User.findById(req.user._id).select('-passwordHash -otpCode');
    res.json({ user: updatedUser, profile });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
