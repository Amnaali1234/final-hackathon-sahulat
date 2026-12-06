const ProviderProfile = require('../models/ProviderProfile')
const Review = require('../models/Review')
const Service = require('../models/Service')

async function refreshRatings(providerId, serviceId) {
  const updates = [
    Review.aggregate([
      { $match: { provider: providerId, status: 'approved' } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]).then(([rating]) => ProviderProfile.updateOne(
      { _id: providerId },
      { $set: { ratingAverage: rating?.average || 0, ratingCount: rating?.count || 0 } },
    )),
  ]
  if (serviceId) {
    updates.push(Review.aggregate([
      { $match: { service: serviceId, status: 'approved' } },
      { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]).then(([rating]) => Service.updateOne(
      { _id: serviceId },
      { $set: { ratingAverage: rating?.average || 0, ratingCount: rating?.count || 0 } },
    )))
  }
  await Promise.all(updates)
}

module.exports = refreshRatings
