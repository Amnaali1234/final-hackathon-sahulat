const router = require('express').Router()
const path = require('path')
const fs = require('fs')
const User = require('../models/User')
const ProviderProfile = require('../models/ProviderProfile')
const Booking = require('../models/Booking')
const Service = require('../models/Service')
const Payment = require('../models/Payment')
const Category = require('../models/Category')
const { notifyUser } = require('../utils/notifications')
const { auth, requireRole } = require('../middleware/auth')

router.use(auth, requireRole('admin'))

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getPagination(query, defaultLimit = 20) {
  const page = Number(query.page || 1)
  const limit = Number(query.limit || defaultLimit)
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) return null
  return { page, limit, skip: (page - 1) * limit }
}

function parseDate(value, endOfDate = false) {
  if (typeof value !== 'string') return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T${endOfDate ? '23:59:59.999' : '00:00:00.000'}Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null
  }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function getDateFilter(query) {
  if (!query.from && !query.to) return {}
  if ((query.from && typeof query.from !== 'string') || (query.to && typeof query.to !== 'string')) return null
  const from = query.from ? parseDate(query.from) : null
  const to = query.to ? parseDate(query.to, true) : null
  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime())) || (from && to && from > to)) return null
  if ((query.from && !from) || (query.to && !to)) return null
  const createdAt = {}
  if (from) createdAt.$gte = from
  if (to) createdAt.$lte = to
  return { createdAt }
}

router.get('/analytics', async (_req, res, next) => {
  try {
    const [totalUsers, totalCustomers, totalProviders, verifiedProviders, totalBookings] = await Promise.all([
      User.countDocuments(), User.countDocuments({ role: 'customer' }), User.countDocuments({ role: 'provider' }),
      ProviderProfile.countDocuments({ verificationStatus: 'approved' }), Booking.countDocuments(),
    ])
    const dateFilter = getDateFilter(_req.query)
    if (!dateFilter) return res.status(400).json({ message: 'Provide a valid analytics date range' })
    const [byStatus, byCategory, byArea, recentBookings, revenue] = await Promise.all([
      Booking.aggregate([{ $match: dateFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $match: dateFilter }, { $lookup: { from: 'services', localField: 'service', foreignField: '_id', as: 'service' } }, { $unwind: '$service' }, { $group: { _id: '$service.category', count: { $sum: 1 } } }]),
      Booking.aggregate([{ $match: dateFilter }, { $group: { _id: '$address.area', count: { $sum: 1 } } }, { $sort: { count: -1 } }, { $limit: 10 }]),
      Booking.find(dateFilter).populate('customer service', 'name name').sort({ createdAt: -1 }).limit(10),
      Payment.aggregate([{ $match: { status: 'paid', ...dateFilter } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ])
    res.json({
      totals: { totalUsers, totalCustomers, totalProviders, verifiedProviders, totalBookings, simulatedRevenue: revenue[0]?.total || 0 },
      byStatus, byCategory, byArea, recentBookings,
    })
  } catch (error) { next(error) }
})

router.get('/users', async (req, res, next) => {
  try {
    const page = getPagination(req.query)
    if (!page) return res.status(400).json({ message: 'page and limit must be positive integers; limit cannot exceed 100' })
    if (req.query.role && !['customer', 'provider', 'admin'].includes(req.query.role)) {
      return res.status(400).json({ message: 'Choose a valid user role' })
    }
    if (req.query.search && typeof req.query.search !== 'string') return res.status(400).json({ message: 'search must be text' })
    const filter = {}
    if (req.query.role) filter.role = req.query.role
    if (req.query.search) {
      const search = new RegExp(escapeRegex(String(req.query.search).slice(0, 100)), 'i')
      filter.$or = [{ name: search }, { email: search }]
    }
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      User.countDocuments(filter),
    ])
    res.json({ users, pagination: { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) } })
  } catch (error) { next(error) }
})

router.patch('/users/:id', async (req, res, next) => {
  try {
    if (typeof req.body.active !== 'boolean') return res.status(400).json({ message: 'active must be a boolean' })
    const user = await User.findByIdAndUpdate(req.params.id, { active: req.body.active }, { new: true, runValidators: true })
    if (!user) return res.status(404).json({ message: 'User not found' })
    res.json({ user })
  } catch (error) { next(error) }
})

router.get('/providers', async (_req, res, next) => {
  try {
    const providers = await ProviderProfile.find().populate('user', 'name email phone active').sort({ createdAt: -1 })
    res.json({ providers })
  } catch (error) { next(error) }
})

router.get('/providers/:id/documents/:documentId', async (req, res, next) => {
  try {
    const provider = await ProviderProfile.findById(req.params.id)
    const document = provider?.documents.id(req.params.documentId)
    if (!document) return res.status(404).json({ message: 'Document not found' })
    if (typeof document.path === 'string' && document.path.startsWith('https://res.cloudinary.com/')) {
      const documentUrl = new URL(document.path)
      const storedDocument = await fetch(documentUrl, { redirect: 'error' })
      if (!storedDocument.ok) return res.status(502).json({ message: 'Stored document could not be retrieved' })
      res.setHeader('Content-Disposition', `inline; filename="${document.name}"`)
      res.setHeader('Content-Type', document.mimeType || 'application/octet-stream')
      return res.send(Buffer.from(await storedDocument.arrayBuffer()))
    }
    const filePath = path.join(__dirname, '..', 'uploads', 'providers', document.path)
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Stored document not found' })
    res.setHeader('Content-Disposition', `inline; filename="${document.name}"`)
    res.sendFile(filePath)
  } catch (error) { next(error) }
})

router.patch('/providers/:id/verification', async (req, res, next) => {
  try {
    const status = req.body.status
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be approved or rejected' })
    const update = { verificationStatus: status, rejectionReason: status === 'rejected' ? req.body.reason : undefined }
    if (status === 'approved') update.verifiedAt = new Date()
    const provider = await ProviderProfile.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true })
    if (!provider) return res.status(404).json({ message: 'Provider not found' })
    await notifyUser(req.app.get('io'), {
      user: provider.user,
      title: status === 'approved' ? 'Provider application approved' : 'Provider application rejected',
      message: status === 'approved'
        ? 'Your provider profile has been verified.'
        : `Your provider application was rejected${provider.rejectionReason ? `: ${provider.rejectionReason}` : '.'}`,
      type: 'provider',
      data: { providerId: provider._id, status },
    })
    res.json({ provider })
  } catch (error) { next(error) }
})

router.patch('/providers/:id/status', async (req, res, next) => {
  try {
    if (typeof req.body.active !== 'boolean') {
      return res.status(400).json({ message: 'active must be a boolean' })
    }
    const provider = await ProviderProfile.findById(req.params.id)
    if (!provider) return res.status(404).json({ message: 'Provider not found' })
    const user = await User.findByIdAndUpdate(provider.user, { active: req.body.active }, {
      new: true,
      runValidators: true,
    }).select('name email active')
    if (!user) return res.status(404).json({ message: 'Provider account not found' })
    res.json({ provider, user })
  } catch (error) { next(error) }
})

router.get('/bookings', async (req, res, next) => {
  try {
    const page = getPagination(req.query)
    if (!page) return res.status(400).json({ message: 'page and limit must be positive integers; limit cannot exceed 100' })
    if (req.query.status && !['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].includes(req.query.status)) {
      return res.status(400).json({ message: 'Choose a valid booking status' })
    }
    if (req.query.search && typeof req.query.search !== 'string') return res.status(400).json({ message: 'search must be text' })
    const filter = {}
    if (req.query.status) filter.status = req.query.status
    if (req.query.search) filter.trackingNumber = new RegExp(escapeRegex(String(req.query.search).slice(0, 100)), 'i')
    const dateFilter = getDateFilter(req.query)
    if (!dateFilter) return res.status(400).json({ message: 'Provide a valid booking date range' })
    Object.assign(filter, dateFilter)
    const [bookings, total] = await Promise.all([
      Booking.find(filter).populate('customer service provider', 'name name businessName').sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      Booking.countDocuments(filter),
    ])
    res.json({ bookings, pagination: { page: page.page, limit: page.limit, total, totalPages: Math.ceil(total / page.limit) } })
  } catch (error) { next(error) }
})

router.get('/services', async (_req, res, next) => {
  try {
    const services = await Service.find().sort({ category: 1, name: 1 })
    res.json({ services })
  } catch (error) { next(error) }
})

router.post('/services', async (req, res, next) => {
  try {
    const category = await Category.findOne({ name: req.body.category, active: true })
    if (!category) return res.status(400).json({ message: 'Choose an active service category' })
    const service = await Service.create(req.body)
    res.status(201).json({ service })
  } catch (error) { next(error) }
})

router.patch('/services/:id', async (req, res, next) => {
  try {
    if (req.body.category) {
      const category = await Category.findOne({ name: req.body.category, active: true })
      if (!category) return res.status(400).json({ message: 'Choose an active service category' })
    }
    const service = await Service.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!service) return res.status(404).json({ message: 'Service not found' })
    res.json({ service })
  } catch (error) { next(error) }
})

router.delete('/services/:id', async (req, res, next) => {
  try {
    const service = await Service.findByIdAndUpdate(req.params.id, { active: false }, { new: true })
    if (!service) return res.status(404).json({ message: 'Service not found' })
    res.json({ service })
  } catch (error) { next(error) }
})
module.exports = router
