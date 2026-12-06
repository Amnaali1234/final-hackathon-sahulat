const Notification = require('../models/Notification')
const User = require('../models/User')

async function notifyUser(io, { user, title, message, type = 'booking', data }) {
  const notification = await Notification.create({ user, title, message, type, data })
  io?.to(`user:${user}`).emit('notification:new', { notification })
  return notification
}

async function notifyRole(io, role, notification) {
  const users = await User.find({ role, active: true }).select('_id')
  return Promise.all(users.map(({ _id }) => notifyUser(io, { ...notification, user: _id })))
}

module.exports = { notifyUser, notifyRole }
