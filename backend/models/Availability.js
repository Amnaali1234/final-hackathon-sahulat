const mongoose = require('mongoose')
const schema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderProfile', required: true },
  date: { type: Date, required: true },
  slots: [{ start: String, end: String, available: { type: Boolean, default: true } }],
}, { timestamps: true })
schema.index({ provider: 1, date: 1 }, { unique: true })
module.exports = mongoose.model('Availability', schema)
