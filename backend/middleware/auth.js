const jwt = require('jsonwebtoken')
const User = require('../models/User')

async function auth(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return res.status(401).json({ message: 'Authentication required' })
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET)
    const user = await User.findById(payload.sub)
    if (!user || !user.active) return res.status(401).json({ message: 'Invalid or inactive account' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' })
  }
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Insufficient permissions' })

module.exports = { auth, requireRole }
