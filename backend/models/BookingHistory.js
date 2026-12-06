const mongoose = require('mongoose')
const historySchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, immutable: true },
  status: { type: String, required: true, immutable: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  note: { type: String, immutable: true },
}, { timestamps: true, immutable: true })
historySchema.index({ booking: 1, createdAt: 1 })
module.exports = mongoose.model('BookingHistory', historySchema)
