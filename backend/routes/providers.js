const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const ProviderProfile = require('../models/ProviderProfile')
const Availability = require('../models/Availability')
const User = require('../models/User')
const upload = require('../middleware/upload')
const { notifyRole, notifyUser } = require('../utils/notifications')
const { auth, requireRole } = require('../middleware/auth')

const publicProviderFields = 'businessName bio categories serviceArea verificationStatus ratingAverage ratingCount available'

function providerScheduleDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

function validateSlots(slots) {
  if (!Array.isArray(slots) || slots.length > 12 ||
    slots.some((slot) => !slot || typeof slot.start !== 'string' || typeof slot.end !== 'string')) return false
  const sorted = [...slots].sort((a, b) => String(a.start).localeCompare(String(b.start)))
  for (let i = 0; i < sorted.length; i += 1) {
    const slot = sorted[i]
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.start) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(slot.end) ||
      slot.start >= slot.end ||
      (i > 0 && sorted[i - 1].end > slot.start)) return false
  }
  return true
}

async function getApprovedProfile(req, res) {
  const profile = await ProviderProfile.findOne({ user: req.user._id })
  if (!profile) {
    res.status(404).json({ message: 'Submit a provider application before managing availability' })
    return null
  }
  if (profile.verificationStatus !== 'approved') {
    res.status(403).json({ message: 'An approved provider profile is required' })
    return null
  }
  return profile
}

router.get('/availability', auth, requireRole('provider'), async (req, res, next) => {
  try {
    const profile = await getApprovedProfile(req, res)
    if (!profile) return
    const from = req.query.from
      ? providerScheduleDate(req.query.from)
      : new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z')
    if (!from) return res.status(400).json({ message: 'from must be a valid YYYY-MM-DD date' })
    const to = req.query.to ? providerScheduleDate(req.query.to) : new Date(from.getTime() + 13 * 86400000)
    if (!to || to < from || to - from > 90 * 86400000) {
      return res.status(400).json({ message: 'Choose a valid availability date range of up to 90 days' })
    }
    const availability = await Availability.find({
      provider: profile._id,
      date: { $gte: from, $lte: to },
    }).sort({ date: 1 })
    res.json({ available: profile.available, availability })
  } catch (error) { next(error) }
})

router.put('/availability', auth, requireRole('provider'), async (req, res, next) => {
  try {
    const date = providerScheduleDate(req.body.date)
    if (!date || !validateSlots(req.body.slots)) {
      return res.status(400).json({ message: 'Provide a valid date and up to 12 non-overlapping time slots' })
    }
    const profile = await getApprovedProfile(req, res)
    if (!profile) return
    const availability = await Availability.findOneAndUpdate(
      { provider: profile._id, date },
      { $set: { slots: req.body.slots } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    )
    res.json({ availability })
  } catch (error) { next(error) }
})

router.patch('/availability/status', auth, requireRole('provider'), async (req, res, next) => {
  try {
    if (typeof req.body.available !== 'boolean') {
      return res.status(400).json({ message: 'available must be a boolean' })
    }
    const profile = await getApprovedProfile(req, res)
    if (!profile) return
    profile.available = req.body.available
    await profile.save()
    res.json({ available: profile.available })
  } catch (error) { next(error) }
})

router.get('/applications', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const filter = {}
    if (req.query.status) filter.verificationStatus = req.query.status
    const applications = await ProviderProfile.find(filter)
      .populate('user', 'name email phone active')
      .sort({ createdAt: -1 })
    res.json({ applications })
  } catch (error) { next(error) }
})

router.get('/', async (req, res, next) => {
  try {
    const filter = { verificationStatus: 'approved' }
    if (req.query.area !== undefined) {
      if (typeof req.query.area !== 'string' || req.query.area.length > 100) {
        return res.status(400).json({ message: 'area must be text and cannot exceed 100 characters' })
      }
      const area = req.query.area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.serviceArea = new RegExp(area, 'i')
    }
    const providers = await ProviderProfile.find(filter)
      .select(publicProviderFields)
      .populate('user', 'name avatar')
    res.json({ providers })
  } catch (error) { next(error) }
})

router.post('/apply', auth, requireRole('provider'), upload.array('documents', 5), async (req, res, next) => {
  try {
    if (!req.files?.length) return res.status(400).json({ message: 'At least one verification document is required' })
    const existing = await ProviderProfile.findOne({ user: req.user._id })
    if (existing) return res.status(409).json({ message: 'An application already exists' })
    const documents = req.files.map((file) => ({ name: file.originalname, path: file.filename, mimeType: file.mimetype }))
    const profile = await ProviderProfile.create({
      user: req.user._id,
      businessName: req.body.businessName,
      bio: req.body.bio,
      categories: req.body.categories ? String(req.body.categories).split(',').map((v) => v.trim()) : [],
      serviceArea: req.body.serviceArea,
      documents,
    })
    await notifyRole(req.app.get('io'), 'admin', {
      title: 'Provider application received',
      message: `${profile.businessName} submitted a verification application`,
      type: 'provider',
      data: { providerId: profile._id },
    })
    res.status(201).json({ profile })
  } catch (error) { next(error) }
})

router.get('/me', auth, requireRole('provider'), async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id })
    res.json({ profile })
  } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ _id: req.params.id, verificationStatus: 'approved' })
      .select(publicProviderFields)
      .populate('user', 'name avatar')
    if (!profile) return res.status(404).json({ message: 'Provider not found' })
    res.json({ profile })
  } catch (error) { next(error) }
})
module.exports = router
