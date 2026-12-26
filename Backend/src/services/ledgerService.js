const { v4: uuidv4 } = require('uuid');
const FinancialLedger = require('../models/FinancialLedger');
const AdminActivityLog = require('../models/AdminActivityLog');

/**
 * Create an immutable double-entry financial ledger record.
 */
async function recordLedgerEntry({
  userId,
  transactionType,
  debitAccount,
  creditAccount,
  amount,
  status = 'COMPLETED',
  referenceNumber,
  description = '',
  metadata = {},
}) {
  const entry = await FinancialLedger.create({
    transactionId: `TXN-${uuidv4().slice(0, 12).toUpperCase()}`,
    userId,
    transactionType,
    debitAccount,
    creditAccount,
    amount: Number(Number(amount).toFixed(2)),
    status,
    referenceNumber: referenceNumber || `REF-${uuidv4().slice(0, 10).toUpperCase()}`,
    description,
    metadata,
  });
  return entry;
}

/**
 * Record an immutable admin audit log entry.
 */
async function recordAdminLog({ adminId, action, targetType, targetId = '', details = {}, ipAddress = '' }) {
  return AdminActivityLog.create({
    adminId,
    action,
    targetType,
    targetId: String(targetId),
    details,
    ipAddress,
  });
}

module.exports = { recordLedgerEntry, recordAdminLog };
