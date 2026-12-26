const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dateOfBirth: { type: String, default: '' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    postalCode: { type: String, default: '' },
    country: { type: String, default: 'India' },
    nomineeName: { type: String, default: '' },
    nomineeRelation: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UserProfile', userProfileSchema);
