const router = require('express').Router()
const Notification = require('../models/Notification')
const { auth } = require('../middleware/auth')

router.get('/', auth, async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100)
    const unreadCount = await Notification.countDocuments({ user: req.user._id, read: false })
    res.json({ notifications, unreadCount })
  } catch (error) { next(error) }
})
router.patch('/:id/read', auth, async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { read: true }, { new: true })
    if (!notification) return res.status(404).json({ message: 'Notification not found' })
    res.json({ notification })
  } catch (error) { next(error) }
})
router.patch('/read-all', auth, async (req, res, next) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true })
  res.json({ message: 'All notifications marked as read' })
})
module.exports = router
