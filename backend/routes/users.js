const router = require('express').Router()
const { body, validationResult } = require('express-validator')
const { auth } = require('../middleware/auth')
router.put('/profile', auth, async (req, res, next) => {
  try {
    const allowed = ['name', 'phone', 'language', 'address', 'avatar']
    const updates = {}
    allowed.forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key] })
    const user = await req.user.constructor.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
    res.json({ user })
  } catch (error) { next(error) }
})
module.exports = router
