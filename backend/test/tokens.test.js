const assert = require('node:assert/strict')
const { test } = require('node:test')
const jwt = require('jsonwebtoken')
const { signToken } = require('../utils/tokens')

test('remember-me tokens last longer than standard login tokens', () => {
  const originalSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'

  try {
    const user = { _id: '507f1f77bcf86cd799439011', role: 'customer' }
    const standard = jwt.decode(signToken(user))
    const remembered = jwt.decode(signToken(user, true))
    assert.equal(standard.exp - standard.iat, 7 * 24 * 60 * 60)
    assert.equal(remembered.exp - remembered.iat, 30 * 24 * 60 * 60)
  } finally {
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  }
})
