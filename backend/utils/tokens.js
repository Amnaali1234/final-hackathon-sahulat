const jwt = require('jsonwebtoken')
const signToken = (user, rememberMe = false) =>
  jwt.sign({ sub: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : '7d',
  })
module.exports = { signToken }
