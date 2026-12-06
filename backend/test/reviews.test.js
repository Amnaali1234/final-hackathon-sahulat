const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const Booking = require('../models/Booking')
const Notification = require('../models/Notification')
const ProviderProfile = require('../models/ProviderProfile')
const Review = require('../models/Review')
const Service = require('../models/Service')
const User = require('../models/User')
const reviewRoutes = require('../routes/reviews')

function request(port, path, { method = 'GET', body, token } = {}) {
  return new Promise((resolve, reject) => {
    const headers = {}
    if (body) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    const call = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    call.on('error', reject)
    if (body) call.write(JSON.stringify(body))
    call.end()
  })
}

test('customers may review a completed assigned booking once and update public rating totals', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originals = {
    findUser: User.findById,
    findBooking: Booking.findOne,
    createReview: Review.create,
    aggregateReviews: Review.aggregate,
    findProvider: ProviderProfile.findById,
    updateProvider: ProviderProfile.updateOne,
    updateService: Service.updateOne,
    createNotification: Notification.create,
  }
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'
  const customerId = '507f1f77bcf86cd799439011'
  const providerId = '507f1f77bcf86cd799439012'
  const serviceId = '507f1f77bcf86cd799439013'
  const booking = { _id: '507f1f77bcf86cd799439014', customer: customerId, provider: providerId, service: serviceId, status: 'Completed' }
  let createCalls = 0
  let providerRating
  let serviceRating
  User.findById = async () => ({ _id: customerId, role: 'customer', active: true })
  Booking.findOne = async () => booking
  Review.create = async (data) => { createCalls += 1; return { _id: '507f1f77bcf86cd799439015', ...data } }
  Review.aggregate = async () => [{ average: 4, count: 1 }]
  ProviderProfile.findById = async () => ({ user: '507f1f77bcf86cd799439016' })
  ProviderProfile.updateOne = async (_filter, update) => { providerRating = update.$set }
  Service.updateOne = async (_filter, update) => { serviceRating = update.$set }
  Notification.create = async (data) => data

  const app = express()
  app.use(express.json())
  app.use('/reviews', reviewRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originals.findUser
    Booking.findOne = originals.findBooking
    Review.create = originals.createReview
    Review.aggregate = originals.aggregateReviews
    ProviderProfile.findById = originals.findProvider
    ProviderProfile.updateOne = originals.updateProvider
    Service.updateOne = originals.updateService
    Notification.create = originals.createNotification
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: customerId }, process.env.JWT_SECRET)
  const port = server.address().port
  const response = await request(port, '/reviews', {
    method: 'POST',
    token,
    body: { booking: booking._id, rating: 4, comment: 'Professional service' },
  })
  assert.equal(response.status, 201)
  assert.equal(response.body.review.status, 'approved')
  assert.equal(createCalls, 1)
  assert.equal(providerRating.ratingAverage, 4)
  assert.equal(serviceRating.ratingCount, 1)

  booking.status = 'Requested'
  const incomplete = await request(port, '/reviews', {
    method: 'POST',
    token,
    body: { booking: booking._id, rating: 5 },
  })
  assert.equal(incomplete.status, 400)
  assert.equal(createCalls, 1)
})
