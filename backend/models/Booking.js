const mongoose = require('mongoose')

const bookingStatuses = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled']
const statusHistorySchema = new mongoose.Schema({
  previousStatus: { type: String, enum: bookingStatuses, default: null, immutable: true },
  status: { type: String, enum: bookingStatuses, required: true, immutable: true },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
  note: { type: String, trim: true, maxlength: 500, immutable: true },
  createdAt: { type: Date, default: Date.now, immutable: true },
})

const bookingSchema = new mongoose.Schema({
  trackingNumber: { type: String, required: true, unique: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderProfile' },
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  status: { type: String, enum: bookingStatuses, default: 'Requested' },
  scheduledAt: { type: Date, required: true },
  address: { area: String, city: String, addressLine: String },
  notes: String,
  amount: { type: Number, required: true, min: 0 },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  statusHistory: { type: [statusHistorySchema], default: [] },
}, { timestamps: true })

bookingSchema.index({ customer: 1, status: 1 })
bookingSchema.index({ provider: 1, status: 1 })
module.exports = mongoose.model('Booking', bookingSchema)
