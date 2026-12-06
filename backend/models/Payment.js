const mongoose = require('mongoose')
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  amount: { type: Number, required: true, min: 0 },
  idempotencyKey: { type: String, required: true, unique: true },
  status: { type: String, enum: ['processing', 'paid', 'failed'], default: 'processing' },
  failureReason: { type: String, trim: true, maxlength: 500 },
  receiptNumber: { type: String, required: true, unique: true },
}, { timestamps: true })
schema.index({ booking: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['processing', 'paid'] } } })
module.exports = mongoose.model('Payment', schema)
