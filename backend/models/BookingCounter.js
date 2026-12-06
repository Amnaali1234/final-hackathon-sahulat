const mongoose = require('mongoose')

const bookingCounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  sequence: { type: Number, required: true, default: 0, min: 0 },
})

module.exports = mongoose.model('BookingCounter', bookingCounterSchema)
