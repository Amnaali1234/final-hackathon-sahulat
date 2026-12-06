require('dotenv').config()
const mongoose = require('mongoose')

mongoose.set('autoIndex', false)
const Payment = require('../models/Payment')

async function migratePaymentBookingIndex() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required')
  await mongoose.connect(process.env.MONGO_URI)

  const duplicates = await Payment.aggregate([
    { $match: { status: { $in: ['processing', 'paid'] } } },
    { $group: { _id: '$booking', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 10 },
  ])
  if (duplicates.length) {
    throw new Error(`Cannot migrate payment index: at least ${duplicates.length} booking(s) have multiple active payments`)
  }

  const desiredPartialFilter = { status: { $in: ['processing', 'paid'] } }
  let indexes = []
  try {
    indexes = await Payment.collection.indexes()
  } catch (error) {
    if (error.code !== 26) throw error
  }
  for (const index of indexes) {
    const bookingOnly = Object.keys(index.key).length === 1 && index.key.booking === 1
    if (!bookingOnly) continue
    const activeStatuses = index.partialFilterExpression?.status?.$in
    const alreadyCorrect = index.unique && Array.isArray(activeStatuses) &&
      activeStatuses.length === 2 && activeStatuses.includes('processing') && activeStatuses.includes('paid') &&
      Object.keys(index.partialFilterExpression).length === 1
    if (!alreadyCorrect || index.name !== 'booking_1') await Payment.collection.dropIndex(index.name)
  }
  await Payment.collection.createIndex(
    { booking: 1 },
    { name: 'booking_1', unique: true, partialFilterExpression: desiredPartialFilter },
  )
  console.log('Payment booking uniqueness index is up to date.')
}

if (require.main === module) {
  migratePaymentBookingIndex()
    .catch((error) => {
      console.error('Payment index migration failed:', error)
      process.exitCode = 1
    })
    .finally(async () => {
      if (mongoose.connection.readyState) await mongoose.disconnect()
    })
}

module.exports = migratePaymentBookingIndex
