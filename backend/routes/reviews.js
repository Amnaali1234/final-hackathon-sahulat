const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const Booking = require('../models/Booking')
const ProviderProfile = require('../models/ProviderProfile')
const Review = require('../models/Review')
const { notifyUser } = require('../utils/notifications')
const refreshRatings = require('../utils/reviewRatings')
const { auth, requireRole } = require('../middleware/auth')

const validate = (req, res, next) => {
  const result = validationResult(req)
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg })
  next()
}

function pagination(query) {
  const page = Number(query.page || 1)
  const limit = Number(query.limit || 10)
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return null
  return { page, limit, skip: (page - 1) * limit }
}

router.post('/', auth, requireRole('customer'), [
  body('booking').isMongoId(),
  body('rating').isInt({ min: 1, max: 5 }),
  body('comment').optional().trim().isLength({ max: 1000 }),
], validate, async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.body.booking, customer: req.user._id })
    if (!booking) return res.status(404).json({ message: 'Completed booking not found' })
    if (booking.status !== 'Completed' || !booking.provider) {
      return res.status(400).json({ message: 'Only completed bookings assigned to a provider can be reviewed' })
    }
    let review
    try {
      review = await Review.create({
        booking: booking._id,
        customer: req.user._id,
        provider: booking.provider,
        service: booking.service,
        rating: Number(req.body.rating),
        comment: req.body.comment || '',
        status: 'approved',
      })
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: 'This booking already has a review' })
      throw error
    }
    await refreshRatings(booking.provider, booking.service)
    const provider = await ProviderProfile.findById(booking.provider)
    if (provider) {
      await notifyUser(req.app.get('io'), {
        user: provider.user,
        title: 'New customer review',
        message: `A customer rated your ${req.body.rating}-star service`,
        type: 'review',
        data: { bookingId: booking._id, reviewId: review._id },
      })
    }
    res.status(201).json({ review })
  } catch (error) { next(error) }
})

router.get('/booking/:bookingId', auth, requireRole('customer'), async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.bookingId, customer: req.user._id })
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    const review = await Review.findOne({ booking: booking._id })
    res.json({ review })
  } catch (error) { next(error) }
})

router.get('/mine', auth, async (req, res, next) => {
  try {
    let filter
    if (req.user.role === 'customer') filter = { customer: req.user._id }
    else if (req.user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id })
      if (!profile) return res.json({ reviews: [] })
      filter = { provider: profile._id, status: 'approved' }
    } else return res.status(403).json({ message: 'Only customers and providers can view personal reviews' })
    const reviews = await Review.find(filter).populate('customer', 'name').populate('service', 'name').sort({ createdAt: -1 })
    res.json({ reviews })
  } catch (error) { next(error) }
})

router.get('/provider/:providerId', async (req, res, next) => {
  try {
    const page = pagination(req.query)
    if (!page) return res.status(400).json({ message: 'page and limit must be positive integers; limit cannot exceed 50' })
    const filter = { provider: req.params.providerId, status: 'approved' }
    const [reviews, total] = await Promise.all([
      Review.find(filter).populate('customer', 'name').populate('service', 'name')
        .sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      Review.countDocuments(filter),
    ])
    res.json({ reviews, pagination: { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) } })
  } catch (error) { next(error) }
})

router.get('/admin', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const page = pagination(req.query)
    if (!page) return res.status(400).json({ message: 'page and limit must be positive integers; limit cannot exceed 50' })
    const filter = {}
    if (req.query.status && ['approved', 'rejected'].includes(req.query.status)) filter.status = req.query.status
    const [reviews, total] = await Promise.all([
      Review.find(filter).populate('customer', 'name email').populate('provider', 'businessName').populate('service', 'name')
        .sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      Review.countDocuments(filter),
    ])
    res.json({ reviews, pagination: { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) } })
  } catch (error) { next(error) }
})

router.patch('/admin/:id', auth, requireRole('admin'), [
  body('status').isIn(['approved', 'rejected']),
], validate, async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true })
    if (!review) return res.status(404).json({ message: 'Review not found' })
    await refreshRatings(review.provider, review.service)
    res.json({ review })
  } catch (error) { next(error) }
})

module.exports = router
