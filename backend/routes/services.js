const router = require('express').Router()
const mongoose = require('mongoose')
const Service = require('../models/Service')

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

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
    for (const field of ['sort', 'minPrice', 'maxPrice', 'page', 'limit']) {
      if (req.query[field] !== undefined && typeof req.query[field] !== 'string') {
        return res.status(400).json({ message: `${field} must be a text value` })
      }
    }
    const filter = { active: true }
    if (req.query.category) filter.category = req.query.category
    if (req.query.search?.trim()) {
      const terms = req.query.search.trim().split(/\s+/)
      if (terms.length > 12) return res.status(400).json({ message: 'search cannot contain more than 12 terms' })
      const allTermsPattern = terms.map((term) => `(?=.*${escapeRegex(term)})`).join('') + '.*'
      const partialMatch = new RegExp(allTermsPattern, 'i')
      filter.$or = [
        { name: partialMatch },
        { category: partialMatch },
        { description: partialMatch },
        { keywords: partialMatch },
      ]
    }
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      if ([req.query.minPrice, req.query.maxPrice].some((price) => price !== undefined && !/^\d+(?:\.\d+)?$/.test(price))) {
        return res.status(400).json({ message: 'Provide a valid non-negative price range' })
      }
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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Service ID is invalid' })
    }
    const service = await Service.findOne({ _id: req.params.id, active: true })
    if (!service) return res.status(404).json({ message: 'Service not found' })
    res.json({ service })
  } catch (error) { next(error) }
})
module.exports = router
