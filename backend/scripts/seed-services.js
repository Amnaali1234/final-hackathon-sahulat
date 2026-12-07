require('dotenv').config()
const mongoose = require('mongoose')
const Category = require('../models/Category')
const Service = require('../models/Service')

const categoryRecords = [
  { name: 'Home Services', slug: 'home-services' },
  { name: 'Health & Wellness', slug: 'health-wellness' },
  { name: 'Education & Tutoring', slug: 'education-tutoring' },
  { name: 'Utility Bills', slug: 'utility-bills' },
  { name: 'Other Everyday Services', slug: 'other-everyday-services' },
]

const serviceRecords = [
  {
    name: 'AC Repair & Service',
    slug: 'ac-repair',
    category: 'Home Services',
    description: 'Air conditioner diagnosis, repair, and routine maintenance by a qualified technician.',
    keywords: ['AC', 'air conditioner', 'air conditioning', 'cooling', 'maintenance'],
    image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=85',
    basePrice: 2500,
    estimatedDuration: '1-2 hours',
  },
  {
    name: 'Plumbing Repair',
    slug: 'plumbing-repair',
    category: 'Home Services',
    description: 'Repair common leaks, blocked drains, taps, and household plumbing fixtures.',
    keywords: ['plumber', 'leak', 'drain', 'pipe', 'tap'],
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
    basePrice: 1800,
    estimatedDuration: '1-2 hours',
  },
  {
    name: 'Electrician Visit',
    slug: 'electrician-visit',
    category: 'Home Services',
    description: 'Home electrical inspection and repair for switches, lighting, and wiring issues.',
    keywords: ['electrician', 'electrical', 'wiring', 'lights', 'switches'],
    image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=85',
    basePrice: 1600,
    estimatedDuration: '1-2 hours',
  },
  {
    name: 'Home Cleaning',
    slug: 'home-cleaning',
    category: 'Home Services',
    description: 'Detailed cleaning for living spaces, kitchens, and bathrooms.',
    keywords: ['cleaner', 'deep clean', 'housekeeping'],
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
    basePrice: 2200,
    estimatedDuration: '2–4 hours',
  },
  {
    name: 'Healthcare Consultation',
    slug: 'healthcare-consultation',
    category: 'Health & Wellness',
    description: 'Arrange a healthcare consultation with a qualified local professional.',
    keywords: ['healthcare', 'doctor', 'health', 'wellness', 'consultation'],
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=85',
    basePrice: 3500,
    estimatedDuration: '45-60 minutes',
  },
  {
    name: 'Mathematics Tutoring',
    slug: 'mathematics-tutoring',
    category: 'Education & Tutoring',
    description: 'One-to-one mathematics support tailored to the student level and goals.',
    keywords: ['tutor', 'tutoring', 'math', 'education', 'teacher'],
    image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=900&q=85',
    basePrice: 1500,
    estimatedDuration: '1 hour',
  },
]

async function seedServices() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required')
  await mongoose.connect(process.env.MONGO_URI)

  for (const category of categoryRecords) {
    await Category.updateOne(
      { slug: category.slug },
      { $setOnInsert: category },
      { upsert: true, runValidators: true },
    )
  }

  for (const service of serviceRecords) {
    const { image, keywords, name, ...insertOnly } = service
    await Service.updateOne(
      { slug: service.slug },
      {
        $setOnInsert: insertOnly,
        $set: { image, keywords, name },
      },
      { upsert: true, runValidators: true },
    )
  }

  const [categoryCount, serviceCount] = await Promise.all([
    Category.countDocuments({ active: true }),
    Service.countDocuments({ active: true }),
  ])
  console.log(`Service catalog seed complete: ${serviceCount} active services across ${categoryCount} active categories.`)
}

if (require.main === module) {
  seedServices()
    .catch((error) => {
      console.error('Service catalog seed failed:', error.name)
      process.exitCode = 1
    })
    .finally(async () => {
      if (mongoose.connection.readyState) await mongoose.disconnect()
    })
}

module.exports = seedServices
