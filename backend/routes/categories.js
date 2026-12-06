const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const Category = require('../models/Category')
const Service = require('../models/Service')
const { auth, requireRole } = require('../middleware/auth')

const validate = (req, res, next) => {
  const result = validationResult(req)
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg })
  next()
}

router.get('/', async (_req, res, next) => {
  try {
    const categories = await Category.find({ active: true }).sort({ name: 1 })
    res.json({ categories })
  } catch (error) { next(error) }
})

router.post('/', auth, requireRole('admin'), [
  body('name').trim().isLength({ min: 2, max: 80 }),
  body('slug').trim().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  body('description').optional().trim().isLength({ max: 500 }),
], validate, async (req, res, next) => {
  try {
    const category = await Category.create({
      name: req.body.name,
      slug: req.body.slug,
      description: req.body.description,
    })
    res.status(201).json({ category })
  } catch (error) { next(error) }
})

router.put('/:id', auth, requireRole('admin'), [
  body('name').optional().trim().isLength({ min: 2, max: 80 }),
  body('slug').optional().trim().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  body('description').optional().trim().isLength({ max: 500 }),
  body('active').optional().isBoolean(),
], validate, async (req, res, next) => {
  try {
    const previous = await Category.findById(req.params.id)
    if (!previous) return res.status(404).json({ message: 'Category not found' })
    const updates = {}
    for (const field of ['name', 'slug', 'description', 'active']) {
      if (req.body[field] !== undefined) updates[field] = req.body[field]
    }
    const category = await Category.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
    if (previous.name !== category.name) {
      await Service.updateMany({ category: previous.name }, { category: category.name })
    }
    if (!category.active) {
      await Service.updateMany({ category: category.name }, { active: false })
    }
    res.json({ category })
  } catch (error) { next(error) }
})

router.delete('/:id', auth, requireRole('admin'), async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, { active: false }, { new: true })
    if (!category) return res.status(404).json({ message: 'Category not found' })
    await Service.updateMany({ category: category.name }, { active: false })
    res.json({ category })
  } catch (error) { next(error) }
})

module.exports = router
