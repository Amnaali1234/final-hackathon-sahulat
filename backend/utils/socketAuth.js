const jwt = require('jsonwebtoken')
const User = require('../models/User')

async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Authentication required'))
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(payload.sub)
    if (!user || !user.active) return next(new Error('Invalid or inactive account'))
    socket.userId = String(user._id)
    socket.userRole = user.role
    return next()
  } catch {
    return next(new Error('Invalid socket token'))
  }
}

module.exports = authenticateSocket
