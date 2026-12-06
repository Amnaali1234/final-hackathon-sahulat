const mongoose = require('mongoose')
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, default: 'booking' },
  read: { type: Boolean, default: false },
  data: mongoose.Schema.Types.Mixed,
}, { timestamps: true })
schema.index({ user: 1, read: 1, createdAt: -1 })
module.exports = mongoose.model('Notification', schema)
