const mongoose = require('mongoose');

const kycDocumentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    documentType: { type: String, enum: ['PAN', 'AADHAAR', 'PASSPORT', 'DRIVING_LICENSE'], required: true },
    documentNumberEncrypted: { type: String, required: true },
    documentNumberMasked: { type: String, required: true },
    frontImageUrl: { type: String, required: true },
    backImageUrl: { type: String, default: '' },
    selfieUrl: { type: String, default: '' },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('KycDocument', kycDocumentSchema);
