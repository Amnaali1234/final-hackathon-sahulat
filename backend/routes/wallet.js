const router = require('express').Router()
const mongoose = require('mongoose')
const crypto = require('crypto')
const Wallet = require('../models/Wallet')
const WalletTransaction = require('../models/WalletTransaction')
const Payment = require('../models/Payment')
const Booking = require('../models/Booking')
const { notifyUser } = require('../utils/notifications')
const { auth, requireRole } = require('../middleware/auth')

router.get('/', auth, requireRole('customer'), async (req, res, next) => {
  try {
    const wallet = await Wallet.findOneAndUpdate({ user: req.user._id }, { $setOnInsert: { balance: 0 } }, { upsert: true, new: true })
    const transactions = await WalletTransaction.find({ user: req.user._id })
      .populate('payment', 'receiptNumber status booking amount')
      .sort({ createdAt: -1 })
      .limit(100)
    res.json({ wallet, transactions })
  } catch (error) { next(error) }
})

router.post(['/add', '/add-funds'], auth, requireRole('customer'), async (req, res, next) => {
  try {
    const amount = Number(req.body.amount)
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000 || amount !== Math.round(amount * 100) / 100) {
      return res.status(400).json({ message: 'Enter a valid simulated amount (up to two decimal places)' })
    }
    const wallet = await Wallet.findOneAndUpdate(
      { user: req.user._id },
      { $inc: { balance: amount } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    try {
      await WalletTransaction.create({
        wallet: wallet._id,
        user: req.user._id,
        type: 'credit',
        amount,
        description: 'Simulated wallet top-up',
        reference: `TOPUP-${crypto.randomUUID()}`,
      })
    } catch (error) {
      try {
        const rollback = await Wallet.updateOne({ _id: wallet._id }, { $inc: { balance: -amount } })
        if (!rollback.modifiedCount) throw new Error('Wallet top-up balance rollback did not apply')
      } catch (rollbackError) {
        throw new AggregateError([error, rollbackError], 'Wallet top-up ledger failed and balance rollback was unsuccessful')
      }
      throw error
    }
    res.status(201).json({ wallet })
  } catch (error) { next(error) }
})

router.get('/transactions', auth, requireRole('customer'), async (req, res, next) => {
  try {
    const transactions = await WalletTransaction.find({ user: req.user._id })
      .populate('payment', 'receiptNumber status booking amount')
      .sort({ createdAt: -1 })
      .limit(100)
    res.json({ transactions })
  } catch (error) { next(error) }
})

router.get('/transactions/:id', auth, requireRole('customer'), async (req, res, next) => {
  try {
    const transaction = await WalletTransaction.findOne({ _id: req.params.id, user: req.user._id })
      .populate('payment', 'receiptNumber status booking amount')
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' })
    res.json({ transaction })
  } catch (error) { next(error) }
})

router.post('/pay/:bookingId', auth, requireRole('customer'), async (req, res, next) => {
  const idempotencyKey = req.header('Idempotency-Key')?.trim()
  if (!idempotencyKey || idempotencyKey.length > 128) {
    return res.status(400).json({ message: 'A valid Idempotency-Key header is required' })
  }
  let reservation
  try {
    const existing = await Payment.findOne({ idempotencyKey })
    if (existing) {
      if (String(existing.user) !== String(req.user._id)) return res.status(403).json({ message: 'Idempotency key belongs to another user' })
      if (String(existing.booking) !== req.params.bookingId) return res.status(409).json({ message: 'Idempotency key was already used for another booking' })
      if (existing.status === 'paid') return res.json({ payment: existing, replayed: true })
      return res.status(409).json({ message: 'This payment request is already being processed or has failed', payment: existing })
    }
    const booking = await Booking.findOne({ _id: req.params.bookingId, customer: req.user._id })
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    if (booking.paymentStatus === 'paid') return res.status(409).json({ message: 'Booking already paid' })
    if (booking.status !== 'Completed') return res.status(400).json({ message: 'Payment is available after the service is completed' })
    reservation = await Payment.create({
      user: req.user._id,
      booking: booking._id,
      amount: booking.amount,
      idempotencyKey,
      receiptNumber: `RCPT-${crypto.randomUUID()}`,
      status: 'processing',
    })
    const result = await chargeWallet(reservation, booking, req.user._id)
    await notifyUser(req.app.get('io'), {
      user: req.user._id,
      title: 'Payment successful',
      message: `Payment for ${booking.trackingNumber} is complete.`,
      type: 'payment',
      data: { paymentId: result.payment._id, receiptNumber: result.payment.receiptNumber },
    })
    res.status(201).json(result)
  } catch (error) {
    if (error.code === 11000) {
      const [payment, bookingPayment] = await Promise.all([
        Payment.findOne({ idempotencyKey }),
        Payment.findOne({ booking: req.params.bookingId }),
      ])
      if (payment) {
        if (String(payment.user) !== String(req.user._id)) {
          return res.status(403).json({ message: 'Idempotency key belongs to another user' })
        }
        if (String(payment.booking) !== req.params.bookingId) {
          return res.status(409).json({ message: 'Idempotency key was already used for another booking' })
        }
        if (payment.status === 'paid') return res.json({ payment, replayed: true })
        return res.status(409).json({ message: 'This payment request is already being processed or has failed', payment })
      }
      if (bookingPayment) return res.status(409).json({ message: 'A payment already exists for this booking' })
    }
    if (reservation && !error.compensationFailed) {
      try {
        await Payment.findOneAndUpdate(
          { _id: reservation._id, status: 'processing' },
          { $set: { status: 'failed', failureReason: error.message } },
          { new: true },
        )
      } catch (failureError) {
        return next(new AggregateError([error, failureError], 'Payment failed and its status could not be updated'))
      }
    }
    next(error)
  }
})

function isTransactionUnsupported(error) {
  return error.code === 20 || error.code === 303 ||
    /Transaction numbers are only allowed|replica set member or mongos/i.test(error.message || '')
}

function paymentError(message, status, code) {
  const error = new Error(message)
  error.status = status
  error.code = code
  return error
}

async function applyPayment(reservation, booking, userId, session) {
  const options = session ? { new: true, session } : { new: true }
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId, balance: { $gte: booking.amount } },
    { $inc: { balance: -booking.amount } },
    options,
  )
  if (!wallet) throw paymentError('Insufficient simulated wallet balance', 402, 'INSUFFICIENT_FUNDS')

  const [transaction] = await WalletTransaction.create([{
    wallet: wallet._id,
    user: userId,
    type: 'debit',
    amount: booking.amount,
    description: `Payment for ${booking.trackingNumber}`,
    reference: booking.trackingNumber,
    payment: reservation._id,
  }], session ? { session } : {})

  const paidBooking = await Booking.findOneAndUpdate(
    { _id: booking._id, customer: userId, status: 'Completed', paymentStatus: 'pending' },
    { $set: { paymentStatus: 'paid' } },
    options,
  )
  if (!paidBooking) throw paymentError('Booking is no longer eligible for payment', 409, 'BOOKING_PAYMENT_CONFLICT')

  const payment = await Payment.findOneAndUpdate(
    { _id: reservation._id, status: 'processing' },
    { $set: { status: 'paid' }, $unset: { failureReason: 1 } },
    options,
  )
  if (!payment) throw paymentError('Payment reservation is no longer active', 409, 'PAYMENT_RESERVATION_CONFLICT')
  return { payment, walletBalance: wallet.balance, transactionId: transaction._id }
}

async function applyPaymentWithCompensation(reservation, booking, userId) {
  let wallet
  let debitTransactionCreated = false
  let bookingWasMarkedPaid = false
  try {
    wallet = await Wallet.findOneAndUpdate(
      { user: userId, balance: { $gte: booking.amount } },
      { $inc: { balance: -booking.amount } },
      { new: true },
    )
    if (!wallet) throw paymentError('Insufficient simulated wallet balance', 402, 'INSUFFICIENT_FUNDS')

    const transaction = await WalletTransaction.create({
      wallet: wallet._id,
      user: userId,
      type: 'debit',
      amount: booking.amount,
      description: `Payment for ${booking.trackingNumber}`,
      reference: booking.trackingNumber,
      payment: reservation._id,
    })
    debitTransactionCreated = true
    const paidBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, customer: userId, status: 'Completed', paymentStatus: 'pending' },
      { $set: { paymentStatus: 'paid' } },
      { new: true },
    )
    if (!paidBooking) throw paymentError('Booking is no longer eligible for payment', 409, 'BOOKING_PAYMENT_CONFLICT')
    bookingWasMarkedPaid = true

    const payment = await Payment.findOneAndUpdate(
      { _id: reservation._id, status: 'processing' },
      { $set: { status: 'paid' }, $unset: { failureReason: 1 } },
      { new: true },
    )
    if (!payment) throw paymentError('Payment reservation is no longer active', 409, 'PAYMENT_RESERVATION_CONFLICT')
    return { payment, walletBalance: wallet.balance, transactionId: transaction._id }
  } catch (error) {
    const compensationErrors = []
    if (bookingWasMarkedPaid) {
      try {
        const rollback = await Booking.updateOne(
          { _id: booking._id, paymentStatus: 'paid' },
          { $set: { paymentStatus: 'pending' } },
        )
        if (!rollback.modifiedCount) throw new Error('Booking payment rollback did not apply')
      } catch (rollbackError) { compensationErrors.push(rollbackError) }
    }
    if (wallet) {
      try {
        const rollback = await Wallet.updateOne({ _id: wallet._id }, { $inc: { balance: booking.amount } })
        if (!rollback.modifiedCount) throw new Error('Wallet balance rollback did not apply')
        if (debitTransactionCreated) {
          await WalletTransaction.create({
            wallet: wallet._id,
            user: userId,
            type: 'credit',
            amount: booking.amount,
            description: `Reversal for failed payment ${booking.trackingNumber}`,
            reference: `REVERSAL-${reservation.receiptNumber}`,
          })
        }
      } catch (rollbackError) { compensationErrors.push(rollbackError) }
    }
    if (compensationErrors.length) {
      error.compensationFailed = true
      throw new AggregateError([error, ...compensationErrors], 'Payment failed and compensation was incomplete')
    }
    throw error
  }
}

async function chargeWallet(reservation, booking, userId) {
  let session
  try {
    session = await mongoose.startSession()
    let result
    try {
      await session.withTransaction(async () => {
        result = await applyPayment(reservation, booking, userId, session)
      })
      return result
    } catch (error) {
      if (!isTransactionUnsupported(error)) throw error
    }
  } catch (error) {
    if (!isTransactionUnsupported(error)) throw error
  } finally {
    if (session) await session.endSession()
  }
  return applyPaymentWithCompensation(reservation, booking, userId)
}

module.exports = router
