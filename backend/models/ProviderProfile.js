const mongoose = require('mongoose')

const providerProfileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  businessName: { type: String, required: true },
  bio: String,
  categories: [String],
  serviceArea: { type: String, required: true },
  verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  rejectionReason: String,
  documents: [{ name: String, path: String, mimeType: String, uploadedAt: { type: Date, default: Date.now } }],
  verifiedAt: Date,
  ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0 },
  available: { type: Boolean, default: true },
}, { timestamps: true })

module.exports = mongoose.model('ProviderProfile', providerProfileSchema)
