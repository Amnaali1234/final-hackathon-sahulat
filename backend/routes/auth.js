const router = require('express').Router()
const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const { body, validationResult } = require('express-validator')
const User = require('../models/User')
const Wallet = require('../models/Wallet')
const { signToken } = require('../utils/tokens')
const { auth } = require('../middleware/auth')

const validate = (req, res, next) => {
  const result = validationResult(req)
  if (!result.isEmpty()) return res.status(400).json({ message: result.array()[0].msg, errors: result.array() })
  next()
}

const registrationValidators = [
  body('name').trim().isLength({ min: 2 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('confirmPassword').custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
  body('phone').trim().notEmpty().isLength({ max: 30 }),
]

function inviteCodeMatches(candidate) {
  const expectedCode = process.env.ADMIN_INVITE_CODE
  if (!expectedCode || typeof candidate !== 'string') return false
  const expected = Buffer.from(expectedCode)
  const supplied = Buffer.from(candidate)
  return expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied)
}

async function registerAccount(req, res, next, role) {
  try {
    if (await User.exists({ email: req.body.email })) return res.status(409).json({ message: 'Email already registered' })
    const password = await bcrypt.hash(req.body.password, 12)
    const user = await User.create({ name: req.body.name, email: req.body.email, phone: req.body.phone, role, password })
    await Wallet.create({ user: user._id, balance: 0 })
    res.status(201).json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role } })
  } catch (error) { next(error) }
}

router.post('/register', registrationValidators, validate, (req, res, next) => {
  const role = req.body.role || 'customer'
  if (!['customer', 'provider'].includes(role)) {
    return res.status(400).json({ message: 'Choose customer or provider registration' })
  }
  return registerAccount(req, res, next, role)
})

router.post('/register-admin', [
  ...registrationValidators,
  body('inviteCode').isString().notEmpty(),
], validate, (req, res, next) => {
  if (!inviteCodeMatches(req.body.inviteCode)) {
    return res.status(403).json({ message: 'A valid admin invite code is required' })
  }
  return registerAccount(req, res, next, 'admin')
})

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 1 }),
], validate, async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email }).select('+password')
    if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: 'Invalid email or password' })
    if (!user.active) return res.status(403).json({ message: 'Account is inactive' })
    res.json({
      token: signToken(user, req.body.rememberMe === true),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    })
  } catch (error) { next(error) }
})

router.get('/me', auth, (req, res) => res.json({ user: req.user }))
router.post('/logout', auth, (_req, res) => res.json({ message: 'Logged out securely' }))
module.exports = router
