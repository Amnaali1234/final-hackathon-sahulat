const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const Booking = require('../models/Booking')
const BookingHistory = require('../models/BookingHistory')
const BookingCounter = require('../models/BookingCounter')
const ProviderProfile = require('../models/ProviderProfile')
const Service = require('../models/Service')
const { notifyUser } = require('../utils/notifications')
const { auth, requireRole } = require('../middleware/auth')

const validate = (req, res, next) => {
  const result = validationResult(req)
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg })
  next()
}

const allowedTransitions = {
  Accepted: ['Requested'],
  'On the way': ['Accepted'],
  'In Progress': ['On the way'],
  Completed: ['In Progress'],
  Cancelled: ['Requested', 'Accepted'],
}

async function nextTrackingNumber() {
  const year = new Date().getFullYear()
  const counterId = `tracking:${year}`
  let counter
  try {
    counter = await BookingCounter.findOneAndUpdate(
      { _id: counterId },
      { $inc: { sequence: 1 } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  } catch (error) {
    if (error.code !== 11000) throw error
    counter = await BookingCounter.findOneAndUpdate(
      { _id: counterId },
      { $inc: { sequence: 1 } },
      { new: true },
    )
  }
  if (!counter) throw new Error('Unable to allocate a booking tracking number')
  return `SH-${year}-${String(counter.sequence).padStart(4, '0')}`
}

router.post('/', auth, requireRole('customer'), [
  body('service').isMongoId(),
  body('scheduledAt').isISO8601(),
  body('address.addressLine').trim().notEmpty(),
  body('address.city').trim().notEmpty(),
  body('address.area').trim().notEmpty(),
  body('provider').optional().isMongoId(),
  body('notes').optional().trim().isLength({ max: 500 }),
], validate, async (req, res, next) => {
  try {
    const scheduledAt = new Date(req.body.scheduledAt)
    if (scheduledAt <= new Date()) return res.status(400).json({ message: 'Choose a future booking time' })
    const service = await Service.findOne({ _id: req.body.service, active: true })
    if (!service) return res.status(404).json({ message: 'Active service not found' })
    let provider = null
    if (req.body.provider) {
      provider = await ProviderProfile.findOne({
        _id: req.body.provider,
        verificationStatus: 'approved',
        available: true,
      })
      if (!provider || !provider.categories.includes(service.category) || !providerCoversAddress(provider, req.body.address)) {
        return res.status(400).json({ message: 'This provider is not available for the selected service and area' })
      }
    }
    const trackingNumber = await nextTrackingNumber()
    const booking = new Booking({
      trackingNumber,
      customer: req.user._id,
      provider: provider?._id,
      service: service._id,
      scheduledAt,
      address: req.body.address,
      notes: req.body.notes,
      amount: service.basePrice,
      statusHistory: [{
        previousStatus: null,
        status: 'Requested',
        performedBy: req.user._id,
        note: 'Booking created',
      }],
    })
    await booking.save()
    await notifyUser(req.app.get('io'), {
      user: req.user._id,
      title: 'Booking created',
      message: `Your ${service.name} request is ${trackingNumber}`,
      data: { bookingId: booking._id, trackingNumber },
    })
    if (provider) {
      await notifyUser(req.app.get('io'), {
        user: provider.user,
        title: 'New job request',
        message: `${service.name} booking ${trackingNumber}`,
        data: { bookingId: booking._id, trackingNumber },
      })
      req.app.get('io')?.to(`user:${provider.user}`).emit('booking:new', { bookingId: booking._id, trackingNumber })
    } else {
      const candidates = await ProviderProfile.find({
        verificationStatus: 'approved',
        available: true,
        categories: service.category,
      }).populate('user', '_id')
      for (const candidate of candidates) {
        if (!candidate.user || !providerCoversAddress(candidate, booking.address)) continue
        await notifyUser(req.app.get('io'), {
          user: candidate.user._id,
          title: 'New job request',
          message: `${service.name} is available in ${booking.address.area}`,
          data: { bookingId: booking._id, trackingNumber },
        })
        req.app.get('io')?.to(`user:${candidate.user._id}`).emit('booking:new', { bookingId: booking._id, trackingNumber })
      }
    }
    res.status(201).json({ booking })
  } catch (error) { next(error) }
})

router.get('/', auth, async (req, res, next) => {
  try {
    let filter = {}
    if (req.user.role === 'customer') filter.customer = req.user._id
    if (req.user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id, verificationStatus: 'approved' })
      if (!profile) return res.json({ bookings: [] })
      filter = { $or: [{ provider: profile._id }, { provider: null, status: 'Requested' }] }
      const bookings = await Booking.find(filter).populate('service customer', 'name email name').populate('provider').sort({ createdAt: -1 })
      const eligibleBookings = bookings.filter((booking) => (
        booking.provider || (profile.available &&
          profile.categories.includes(booking.service?.category) &&
          providerCoversAddress(profile, booking.address))
      ))
      const safeBookings = eligibleBookings.map((booking) => {
        if (booking.provider) return booking
        const request = booking.toObject()
        request.address = { area: request.address?.area, city: request.address?.city }
        request.customer = undefined
        request.notes = undefined
        return request
      })
      return res.json({ bookings: safeBookings })
    }
    const bookings = await Booking.find(filter).populate('service customer', 'name email name').populate('provider').sort({ createdAt: -1 })
    res.json({ bookings })
  } catch (error) { next(error) }
})

router.get('/track/:trackingNumber', async (req, res, next) => {
  try {
    const booking = await Booking.findOne({ trackingNumber: req.params.trackingNumber }).populate('service', 'name category')
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    res.json({ trackingNumber: booking.trackingNumber, status: booking.status, scheduledAt: booking.scheduledAt, service: booking.service })
  } catch (error) { next(error) }
})

router.get('/:id', auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('service customer', 'name category name email').populate('provider')
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    const owns = String(booking.customer._id) === String(req.user._id)
    let providerOwns = false
    if (req.user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id })
      providerOwns = profile && String(booking.provider?._id) === String(profile._id)
    }
    if (!owns && !providerOwns && req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized to view this booking' })
    const history = booking.statusHistory.length
      ? booking.statusHistory
      : await BookingHistory.find({ booking: booking._id }).populate('performedBy', 'name role').sort({ createdAt: 1 })
    res.json({ booking, history })
  } catch (error) { next(error) }
})

async function updateBookingStatus(req, res, next, requestedStatus) {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    const status = requestedStatus
    if (!allowedTransitions[status]?.includes(booking.status)) return res.status(400).json({ message: 'Invalid status transition' })
    let providerProfile = null
    let claimingBooking = false
    if (req.user.role === 'provider') {
      providerProfile = await ProviderProfile.findOne({ user: req.user._id, verificationStatus: 'approved' })
      if (!providerProfile) return res.status(403).json({ message: 'An approved provider profile is required' })
      if (booking.provider) {
        if (String(providerProfile._id) !== String(booking.provider)) {
          return res.status(403).json({ message: 'Provider is not assigned to this booking' })
        }
      } else {
        const service = await Service.findById(booking.service)
        if (status !== 'Accepted' || !providerProfile.available ||
          !service || !providerProfile.categories.includes(service.category) ||
          !providerCoversAddress(providerProfile, booking.address)) {
          return res.status(403).json({ message: 'Provider is not eligible to accept this booking' })
        }
        claimingBooking = true
      }
    } else if (req.user.role === 'customer') {
      if (String(booking.customer) !== String(req.user._id) || status !== 'Cancelled') return res.status(403).json({ message: 'Customers may only cancel their own booking' })
    } else if (req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized' })
    if (req.user.role === 'admin' && !booking.provider && status === 'Accepted') {
      return res.status(400).json({ message: 'Assign an approved provider before accepting this booking' })
    }

    const conditions = { _id: booking._id, status: booking.status }
    const update = {
      $set: { status },
      $push: {
        statusHistory: {
          previousStatus: booking.status,
          status,
          performedBy: req.user._id,
          note: req.body.note,
        },
      },
    }
    if (claimingBooking) {
      conditions.provider = null
      update.$set.provider = providerProfile._id
    }
    const updatedBooking = await Booking.findOneAndUpdate(conditions, update, { new: true, runValidators: true })
    if (!updatedBooking) return res.status(409).json({ message: 'Booking changed before this update; refresh and try again' })

    const notification = await notifyUser(req.app.get('io'), {
      user: booking.customer,
      title: 'Booking status updated',
      message: `${booking.trackingNumber} is now ${status}`,
      data: { bookingId: booking._id, status },
    })
    req.app.get('io')?.to(`user:${booking.customer}`).emit('booking:status', { trackingNumber: booking.trackingNumber, status, notification })
    if (booking.provider && req.user.role !== 'provider') {
      const provider = await ProviderProfile.findById(booking.provider)
      if (provider) {
        await notifyUser(req.app.get('io'), {
          user: provider.user,
          title: 'Booking status updated',
          message: `${booking.trackingNumber} is now ${status}`,
          data: { bookingId: booking._id, status },
        })
      }
    }
    res.json({ booking: updatedBooking })
  } catch (error) { next(error) }
}

router.patch('/:id/status', auth, async (req, res, next) => {
  await updateBookingStatus(req, res, next, req.body.status)
})

router.patch('/:id/cancel', auth, requireRole('customer'), async (req, res, next) => {
  await updateBookingStatus(req, res, next, 'Cancelled')
})

router.get('/:id/history', auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
    if (!booking) return res.status(404).json({ message: 'Booking not found' })
    const owns = String(booking.customer) === String(req.user._id)
    let providerOwns = false
    if (req.user.role === 'provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id })
      providerOwns = profile && String(booking.provider?._id || booking.provider) === String(profile._id)
    }
    if (!owns && !providerOwns && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this booking' })
    }
    const history = booking.statusHistory.length
      ? booking.statusHistory
      : await BookingHistory.find({ booking: booking._id }).populate('performedBy', 'name role').sort({ createdAt: 1 })
    res.json({ history })
  } catch (error) { next(error) }
})

function providerCoversAddress(profile, address = {}) {
  const serviceArea = profile.serviceArea?.trim().toLowerCase()
  if (!serviceArea) return false
  const requestedLocation = `${address.area || ''} ${address.city || ''}`.trim().toLowerCase()
  return requestedLocation.includes(serviceArea)
}

module.exports = router
module.exports.nextTrackingNumber = nextTrackingNumber
