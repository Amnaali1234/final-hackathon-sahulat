const router = require('express').Router()
const Service = require('../models/Service')

router.get('/', async (req, res, next) => {
  try {
    const page = Number(req.query.page || 1)
    const limit = Number(req.query.limit || 12)
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 48) {
      return res.status(400).json({ message: 'page and limit must be positive integers; limit cannot exceed 48' })
    }
    if ((req.query.search !== undefined && typeof req.query.search !== 'string') ||
      (req.query.category !== undefined && typeof req.query.category !== 'string')) {
      return res.status(400).json({ message: 'search and category must be text values' })
    }
    if (typeof req.query.search === 'string' && req.query.search.length > 100) {
      return res.status(400).json({ message: 'search cannot exceed 100 characters' })
    }
    const filter = { active: true }
    if (req.query.category) filter.category = req.query.category
    if (req.query.search) filter.$text = { $search: req.query.search }
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      const minPrice = req.query.minPrice === undefined ? 0 : Number(req.query.minPrice)
      const maxPrice = req.query.maxPrice === undefined ? Number.MAX_VALUE : Number(req.query.maxPrice)
      if (!Number.isFinite(minPrice) || minPrice < 0 || !Number.isFinite(maxPrice) || maxPrice < minPrice) {
        return res.status(400).json({ message: 'Provide a valid non-negative price range' })
      }
      filter.basePrice = { $gte: minPrice, $lte: maxPrice }
    }
    const sortBy = req.query.sort || 'name'
    const sort = {
      name: { name: 1 },
      'price-low': { basePrice: 1, name: 1 },
      'price-high': { basePrice: -1, name: 1 },
      rating: { ratingAverage: -1, ratingCount: -1, name: 1 },
    }[sortBy]
    if (!sort) return res.status(400).json({ message: 'sort must be name, price-low, price-high, or rating' })
    const [services, total] = await Promise.all([
      Service.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Service.countDocuments(filter),
    ])
    res.json({ services, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
  } catch (error) { next(error) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const service = await Service.findOne({ _id: req.params.id, active: true })
    if (!service) return res.status(404).json({ message: 'Service not found' })
    res.json({ service })
  } catch (error) { next(error) }
})
module.exports = router
