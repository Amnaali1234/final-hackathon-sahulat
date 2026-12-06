const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const Booking = require('../models/Booking')
const Notification = require('../models/Notification')
const ProviderProfile = require('../models/ProviderProfile')
const Service = require('../models/Service')
const User = require('../models/User')
const bookingRoutes = require('../routes/bookings')

function patchStatus(port, token, status) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ status })
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/bookings/booking-id/status',
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    request.on('error', reject)
    request.end(body)
  })
}

test('a verified matching provider atomically claims an unassigned request', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originals = {
    findUser: User.findById,
    findBooking: Booking.findById,
    updateBooking: Booking.findOneAndUpdate,
    findProvider: ProviderProfile.findOne,
    findService: Service.findById,
    createNotification: Notification.create,
  }
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'

  const providerId = '507f1f77bcf86cd799439011'
  const profileId = '507f1f77bcf86cd799439012'
  const booking = {
    _id: '507f1f77bcf86cd799439013',
    customer: '507f1f77bcf86cd799439014',
    provider: null,
    service: '507f1f77bcf86cd799439015',
    status: 'Requested',
    trackingNumber: 'SH-2026-0001',
    address: { city: 'Karachi', area: 'Gulshan', addressLine: 'Private address' },
  }
  let updateConditions
  let updateDocument
  let updateCalls = 0
  let providerAvailable = true

  User.findById = async () => ({ _id: providerId, role: 'provider', active: true })
  Booking.findById = async () => booking
  Booking.findOneAndUpdate = async (conditions, update) => {
    updateCalls += 1
    updateConditions = conditions
    updateDocument = update
    return { ...booking, provider: profileId, status: 'Accepted' }
  }
  ProviderProfile.findOne = async () => ({
    _id: profileId,
    verificationStatus: 'approved',
    available: providerAvailable,
    categories: ['Home Services'],
    serviceArea: 'Karachi',
  })
  Service.findById = async () => ({ category: 'Home Services' })
  Notification.create = async (data) => data

  const app = express()
  app.use(express.json())
  app.use('/bookings', bookingRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originals.findUser
    Booking.findById = originals.findBooking
    Booking.findOneAndUpdate = originals.updateBooking
    ProviderProfile.findOne = originals.findProvider
    Service.findById = originals.findService
    Notification.create = originals.createNotification
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: providerId }, process.env.JWT_SECRET)
  const port = server.address().port
  const response = await patchStatus(port, token, 'Accepted')

  assert.equal(response.status, 200)
  assert.equal(updateConditions.status, 'Requested')
  assert.equal(updateConditions.provider, null)
  assert.equal(updateDocument.$set.provider, profileId)
  assert.equal(updateDocument.$push.statusHistory.previousStatus, 'Requested')
  assert.equal(updateDocument.$push.statusHistory.status, 'Accepted')

  const invalidTransition = await patchStatus(port, token, 'Completed')
  assert.equal(invalidTransition.status, 400)
  assert.equal(updateCalls, 1)

  providerAvailable = false
  const unavailableProvider = await patchStatus(port, token, 'Accepted')
  assert.equal(unavailableProvider.status, 403)
  assert.equal(updateCalls, 1)
})
