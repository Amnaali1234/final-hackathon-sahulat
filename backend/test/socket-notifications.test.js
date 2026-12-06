const assert = require('node:assert/strict')
const { test } = require('node:test')
const jwt = require('jsonwebtoken')
const Notification = require('../models/Notification')
const User = require('../models/User')
const { notifyUser } = require('../utils/notifications')
const authenticateSocket = require('../utils/socketAuth')

test('socket authorization uses active database roles and notifications persist before emit', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originalFindUser = User.findById
  const originalCreateNotification = Notification.create
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'

  const userId = '507f1f77bcf86cd799439011'
  let active = true
  User.findById = async () => ({ _id: userId, role: 'provider', active })
  const persisted = []
  Notification.create = async (data) => {
    const notification = { _id: 'notification-id', ...data }
    persisted.push(notification)
    return notification
  }
  t.after(() => {
    User.findById = originalFindUser
    Notification.create = originalCreateNotification
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: userId, role: 'admin' }, process.env.JWT_SECRET)
  const socket = { handshake: { auth: { token } } }
  const socketError = await new Promise((resolve) => authenticateSocket(socket, resolve))
  assert.equal(socketError, undefined)
  assert.equal(socket.userRole, 'provider')
  assert.equal(socket.userId, userId)

  active = false
  const inactiveSocketError = await new Promise((resolve) => authenticateSocket(socket, resolve))
  assert.match(inactiveSocketError.message, /inactive/)

  const emitted = []
  const io = { to: (room) => ({ emit: (event, payload) => emitted.push({ room, event, payload }) }) }
  const notification = await notifyUser(io, {
    user: userId,
    title: 'Booking updated',
    message: 'Your booking is in progress.',
    data: { bookingId: 'booking-id' },
  })
  assert.equal(persisted.length, 1)
  assert.equal(notification.title, 'Booking updated')
  assert.equal(emitted[0].room, `user:${userId}`)
  assert.equal(emitted[0].event, 'notification:new')
})
