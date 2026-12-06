const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
  language: { type: String, enum: ['en', 'ur'], default: 'en' },
  active: { type: Boolean, default: true },
  avatar: String,
  address: { area: String, city: String, addressLine: String },
}, { timestamps: true })

module.exports = mongoose.model('User', userSchema)
