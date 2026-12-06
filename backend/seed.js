require('dotenv').config()
const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const User = require('./models/User')
const Wallet = require('./models/Wallet')
const ProviderProfile = require('./models/ProviderProfile')
const Service = require('./models/Service')
const Category = require('./models/Category')
const Booking = require('./models/Booking')
const { nextTrackingNumber } = require('./routes/bookings')

const demoPassword = 'SahulatDemo123!'
const seedBookingNote = 'Seed demonstration booking'
const completedBookingNote = 'Seed completed reviewable booking'

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required')
  await mongoose.connect(process.env.MONGO_URI)

  const password = await bcrypt.hash(demoPassword, 12)
  const accounts = [
    { key: 'customer', name: 'Demo Customer', email: 'customer@sahulat.demo', phone: '03000000001', role: 'customer', balance: 5000 },
    { key: 'provider', name: 'Demo Provider', email: 'provider@sahulat.demo', phone: '03000000002', role: 'provider', balance: 0 },
    { key: 'pendingProvider', name: 'Demo Pending Provider', email: 'pending-provider@sahulat.demo', phone: '03000000004', role: 'provider', balance: 0 },
    { key: 'admin', name: 'Demo Admin', email: 'admin@sahulat.demo', phone: '03000000003', role: 'admin', balance: 0 },
  ]
  const users = {}
  for (const account of accounts) {
    const user = await User.findOneAndUpdate(
      { email: account.email },
      { $setOnInsert: { name: account.name, email: account.email, phone: account.phone, role: account.role, password } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    )
    users[account.key] = user
    await Wallet.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id, balance: account.balance } },
      { upsert: true, setDefaultsOnInsert: true },
    )
  }

  const providerProfile = await ProviderProfile.findOneAndUpdate(
    { user: users.provider._id },
    { $setOnInsert: {
      user: users.provider._id,
      businessName: 'Sahulat Home Experts',
      serviceArea: 'Karachi',
      categories: ['Home Services'],
      verificationStatus: 'approved',
      verifiedAt: new Date(),
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  )
  await ProviderProfile.findOneAndUpdate(
    { user: users.pendingProvider._id },
    { $setOnInsert: {
      user: users.pendingProvider._id,
      businessName: 'Demo Pending Home Provider',
      serviceArea: 'Lahore',
      categories: ['Home Services'],
      verificationStatus: 'pending',
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  )

  const categoryRecords = [
    { name: 'Home Services', slug: 'home-services' },
    { name: 'Health & Wellness', slug: 'health-wellness' },
    { name: 'Education & Tutoring', slug: 'education-tutoring' },
    { name: 'Utility Bills', slug: 'utility-bills' },
    { name: 'Other Everyday Services', slug: 'other-everyday-services' },
  ]
  for (const category of categoryRecords) {
    await Category.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
  }

  const serviceRecords = [
    { name: 'AC Repair', slug: 'ac-repair', category: 'Home Services', description: 'Inspection and repair by a qualified technician.', basePrice: 2500 },
    { name: 'Home Cleaning', slug: 'home-cleaning', category: 'Home Services', description: 'Reliable room and kitchen cleaning.', basePrice: 1800 },
    { name: 'General Physician Visit', slug: 'general-physician', category: 'Health & Wellness', description: 'A home consultation with a licensed physician.', basePrice: 3000 },
    { name: 'Mathematics Tutoring', slug: 'math-tutoring', category: 'Education & Tutoring', description: 'Personalized online or in-person tutoring.', basePrice: 1500 },
  ]
  const services = []
  for (const service of serviceRecords) {
    services.push(await Service.findOneAndUpdate(
      { slug: service.slug },
      { $setOnInsert: service },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    ))
  }

  const existingBooking = await Booking.findOne({ customer: users.customer._id, notes: seedBookingNote })
  if (!existingBooking) {
    await Booking.create({
      trackingNumber: await nextTrackingNumber(),
      customer: users.customer._id,
      provider: providerProfile._id,
      service: services[0]._id,
      status: 'Requested',
      scheduledAt: new Date(Date.now() + 86400000),
      address: { area: 'Gulshan', city: 'Karachi', addressLine: 'Demo address' },
      notes: seedBookingNote,
      amount: services[0].basePrice,
      statusHistory: [{
        previousStatus: null,
        status: 'Requested',
        performedBy: users.customer._id,
        note: seedBookingNote,
      }],
    })
  }
  const existingCompletedBooking = await Booking.findOne({ customer: users.customer._id, notes: completedBookingNote })
  if (!existingCompletedBooking) {
    const completedAt = new Date(Date.now() - 86400000)
    await Booking.create({
      trackingNumber: await nextTrackingNumber(),
      customer: users.customer._id,
      provider: providerProfile._id,
      service: services[0]._id,
      status: 'Completed',
      scheduledAt: completedAt,
      address: { area: 'Gulshan', city: 'Karachi', addressLine: 'Demo address' },
      notes: completedBookingNote,
      amount: services[0].basePrice,
      statusHistory: [
        { previousStatus: null, status: 'Requested', performedBy: users.customer._id, note: 'Seed booking created', createdAt: new Date(completedAt.getTime() - 4 * 3600000) },
        { previousStatus: 'Requested', status: 'Accepted', performedBy: users.provider._id, note: 'Seed provider accepted', createdAt: new Date(completedAt.getTime() - 3 * 3600000) },
        { previousStatus: 'Accepted', status: 'On the way', performedBy: users.provider._id, note: 'Seed provider en route', createdAt: new Date(completedAt.getTime() - 2 * 3600000) },
        { previousStatus: 'On the way', status: 'In Progress', performedBy: users.provider._id, note: 'Seed job started', createdAt: new Date(completedAt.getTime() - 3600000) },
        { previousStatus: 'In Progress', status: 'Completed', performedBy: users.provider._id, note: 'Seed job completed', createdAt: completedAt },
      ],
    })
  }

  console.log('Seed complete. Existing application records were preserved.')
  console.log('Customer: customer@sahulat.demo')
  console.log('Provider: provider@sahulat.demo')
  console.log('Pending provider: pending-provider@sahulat.demo')
  console.log('Admin: admin@sahulat.demo')
  console.log(`Demo password: ${demoPassword}`)
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error('Seed failed:', error)
      process.exitCode = 1
    })
    .finally(async () => {
      if (mongoose.connection.readyState) await mongoose.disconnect()
    })
}

module.exports = seed
