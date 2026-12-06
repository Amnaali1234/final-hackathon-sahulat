const assert = require('node:assert/strict')
const { test } = require('node:test')
const BookingCounter = require('../models/BookingCounter')
const { nextTrackingNumber } = require('../routes/bookings')

test('tracking IDs use an atomic yearly counter and retry an initial duplicate key race', async () => {
  const originalFindOneAndUpdate = BookingCounter.findOneAndUpdate
  let calls = 0
  BookingCounter.findOneAndUpdate = async (_filter, _update, options) => {
    calls += 1
    if (calls === 1) {
      assert.equal(options.upsert, true)
      const error = new Error('duplicate counter key')
      error.code = 11000
      throw error
    }
    return { sequence: 2 }
  }

  try {
    const trackingNumber = await nextTrackingNumber()
    assert.equal(trackingNumber, `SH-${new Date().getFullYear()}-0002`)
    assert.equal(calls, 2)
  } finally {
    BookingCounter.findOneAndUpdate = originalFindOneAndUpdate
  }
})
