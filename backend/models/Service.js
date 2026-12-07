const mongoose = require('mongoose')

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, required: true },
  keywords: { type: [String], default: [] },
  image: { type: String, default: '' },
  basePrice: { type: Number, required: true, min: 0 },
  estimatedDuration: { type: String, trim: true, default: '' },
  ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true },
}, { timestamps: true })

serviceSchema.index({ name: 'text', category: 'text', description: 'text' })
module.exports = mongoose.model('Service', serviceSchema)
