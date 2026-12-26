const express = require('express');
const KycDocument = require('../models/KycDocument');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');
const { encrypt, maskValue } = require('../utils/crypto');
const { sendNotification } = require('../services/notificationService');

const router = express.Router();

// GET /api/kyc/status
router.get('/status', authenticate, async (req, res, next) => {
  try {
    const documents = await KycDocument.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({
      kycStatus: req.user.kycStatus,
      documents,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/kyc/submit
router.post('/submit', authenticate, async (req, res, next) => {
  try {
    const { documentType, documentNumber, frontImageUrl, backImageUrl, selfieUrl } = req.body;
    if (!documentType || !documentNumber || !frontImageUrl) {
      return res.status(400).json({ message: 'Document type, document number, and front image URL are required' });
    }

    const doc = await KycDocument.create({
      userId: req.user._id,
      documentType,
      documentNumberEncrypted: encrypt(documentNumber),
      documentNumberMasked: maskValue(documentNumber),
      frontImageUrl,
      backImageUrl: backImageUrl || '',
      selfieUrl: selfieUrl || '',
      status: 'PENDING',
    });

    await User.findByIdAndUpdate(req.user._id, { kycStatus: 'PENDING' });

    await sendNotification({
      userId: req.user._id,
      type: 'KYC_STATUS',
      title: 'KYC Submitted for Review',
      message: `Your ${documentType} (${doc.documentNumberMasked}) has been submitted and is pending verification.`,
    });

    res.status(201).json({ message: 'KYC submitted successfully', document: doc, kycStatus: 'PENDING' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
