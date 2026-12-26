const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verify JWT bearer token and attach user to req.user.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token required' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash -otpCode');
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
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
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Require specific role(s), e.g., ADMIN.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

/**
 * Require KYC APPROVED — used specifically on withdrawal endpoints.
 */
function requireKycApproved(req, res, next) {
  if (!req.user || req.user.kycStatus !== 'APPROVED') {
    return res.status(403).json({
      message: 'KYC verification is required before withdrawing funds. Please complete your KYC first.',
      code: 'KYC_REQUIRED',
      kycStatus: req.user?.kycStatus || 'NOT_SUBMITTED',
    });
  }
  next();
}

module.exports = { authenticate, requireRole, requireKycApproved };
