const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const Booking = require('../models/Booking')
const Notification = require('../models/Notification')
const Payment = require('../models/Payment')
const User = require('../models/User')
const Wallet = require('../models/Wallet')
const WalletTransaction = require('../models/WalletTransaction')
const walletRoutes = require('../routes/wallet')

function pay(port, token, idempotencyKey) {
  return new Promise((resolve, reject) => {
    const body = ''
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/wallet/pay/booking-id',
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Idempotency-Key': idempotencyKey,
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

test('a completed booking payment is reserved, charged once, and replayed idempotently', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originals = {
    findUser: User.findById,
    findPayment: Payment.findOne,
    createPayment: Payment.create,
    updatePayment: Payment.findOneAndUpdate,
    findBooking: Booking.findOne,
    updateBooking: Booking.findOneAndUpdate,
    debitWallet: Wallet.findOneAndUpdate,
    createTransaction: WalletTransaction.create,
    createNotification: Notification.create,
    startSession: mongoose.startSession,
  }
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'

  const userId = '507f1f77bcf86cd799439011'
  let payment
  let debitCount = 0
  User.findById = async () => ({ _id: userId, role: 'customer', active: true })
  Payment.findOne = async ({ idempotencyKey } = {}) => (
    payment && payment.idempotencyKey === idempotencyKey ? payment : null
  )
  Payment.create = async (data) => {
    payment = { _id: 'payment-id', ...data }
    return payment
  }
  Payment.findOneAndUpdate = async (_filter, update) => {
    Object.assign(payment, update.$set)
    return payment
  }
  Booking.findOne = async () => ({
    _id: 'booking-id',
    customer: userId,
    status: 'Completed',
    paymentStatus: 'pending',
    amount: 1200,
    trackingNumber: 'SH-2026-0001',
  })
  Booking.findOneAndUpdate = async (_filter, update) => ({ paymentStatus: update.$set.paymentStatus })
  Wallet.findOneAndUpdate = async () => {
    debitCount += 1
    return { _id: 'wallet-id', balance: 3800 }
  }
  WalletTransaction.create = async (rows) => rows
  Notification.create = async (data) => data
  mongoose.startSession = async () => ({
    withTransaction: async () => {
      const error = new Error('Transaction numbers are only allowed on a replica set member or mongos')
      error.code = 20
      throw error
    },
    endSession: async () => {},
  })

  const app = express()
  app.use(express.json())
  app.use('/wallet', walletRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originals.findUser
    Payment.findOne = originals.findPayment
    Payment.create = originals.createPayment
    Payment.findOneAndUpdate = originals.updatePayment
    Booking.findOne = originals.findBooking
    Booking.findOneAndUpdate = originals.updateBooking
    Wallet.findOneAndUpdate = originals.debitWallet
    WalletTransaction.create = originals.createTransaction
    Notification.create = originals.createNotification
    mongoose.startSession = originals.startSession
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET)
  const first = await pay(server.address().port, token, 'payment-attempt-001')
  assert.equal(first.status, 201)
  assert.equal(first.body.payment.status, 'paid')
  assert.equal(first.body.walletBalance, 3800)

  const retry = await pay(server.address().port, token, 'payment-attempt-001')
  assert.equal(retry.status, 200)
  assert.equal(retry.body.replayed, true)
  assert.equal(debitCount, 1)
})
