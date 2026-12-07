const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const Category = require('../models/Category')
const ProviderProfile = require('../models/ProviderProfile')
const Service = require('../models/Service')
const User = require('../models/User')
const categoryRoutes = require('../routes/categories')
const providerRoutes = require('../routes/providers')
const adminRoutes = require('../routes/admin')

function request(port, path, { method = 'GET', body, token } = {}) {
  return new Promise((resolve, reject) => {
    const headers = {}
    if (body) headers['Content-Type'] = 'application/json'
    if (token) headers.Authorization = `Bearer ${token}`
    const call = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    call.on('error', reject)
    if (body) call.write(JSON.stringify(body))
    call.end()
  })
}

test('admin category and service writes are role-protected and use active categories', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originalFindUser = User.findById
  const originalCreateCategory = Category.create
  const originalFindCategory = Category.findOne
  const originalCreateService = Service.create
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'

  User.findById = async () => ({ _id: '507f1f77bcf86cd799439011', role: 'admin', active: true })
  Category.create = async (data) => ({ _id: '507f1f77bcf86cd799439012', ...data })
  Category.findOne = async () => ({ name: 'Window Cleaning', active: true })
  Service.create = async (data) => ({ _id: '507f1f77bcf86cd799439013', ...data })

  const app = express()
  app.use(express.json())
  app.use('/api/categories', categoryRoutes)
  app.use('/api/admin', adminRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originalFindUser
    Category.create = originalCreateCategory
    Category.findOne = originalFindCategory
    Service.create = originalCreateService
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const port = server.address().port
  const token = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET)
  const categoryPayload = { name: 'Window Cleaning', slug: 'window-cleaning' }

  const unauthorized = await request(port, '/api/categories', { method: 'POST', body: categoryPayload })
  assert.equal(unauthorized.status, 401)

  const categoryResponse = await request(port, '/api/categories', {
    method: 'POST',
    body: categoryPayload,
    token,
  })
  assert.equal(categoryResponse.status, 201)
  assert.equal(categoryResponse.body.category.name, categoryPayload.name)

  const serviceResponse = await request(port, '/api/admin/services', {
    method: 'POST',
    body: {
      name: 'Window Cleaning',
      slug: 'window-cleaning-service',
      category: categoryPayload.name,
      description: 'Residential window cleaning.',
      basePrice: 1200,
    },
    token,
  })
  assert.equal(serviceResponse.status, 201)
  assert.equal(serviceResponse.body.service.category, categoryPayload.name)
})

test('public provider routes omit phone numbers and verification documents', async (t) => {
  const originalFind = ProviderProfile.find
  const originalFindOne = ProviderProfile.findOne
  const selections = []
  const populationFields = []
  const profile = {
    _id: '507f1f77bcf86cd799439012',
    businessName: 'Public Home Services',
    categories: ['Home Services'],
    serviceArea: 'Karachi',
    verificationStatus: 'approved',
    ratingAverage: 4.8,
    ratingCount: 12,
    available: true,
    user: { _id: '507f1f77bcf86cd799439013', name: 'Public Provider' },
  }
  const query = () => ({
    select(fields) { selections.push(fields); return this },
    populate(_path, fields) { populationFields.push(fields); return Promise.resolve(profile) },
  })
  ProviderProfile.find = () => ({
    select(fields) { selections.push(fields); return this },
    populate(_path, fields) { populationFields.push(fields); return Promise.resolve([profile]) },
  })
  ProviderProfile.findOne = query

  const app = express()
  app.use('/providers', providerRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    ProviderProfile.find = originalFind
    ProviderProfile.findOne = originalFindOne
  })

  const port = server.address().port
  const list = await request(port, '/providers')
  const detail = await request(port, `/providers/${profile._id}`)
  assert.equal(list.status, 200)
  assert.equal(detail.status, 200)
  assert.equal(selections.length, 2)
  assert.ok(selections.every((fields) => !fields.split(' ').includes('documents')))
  assert.deepEqual(populationFields, ['name avatar', 'name avatar'])
  assert.equal('phone' in list.body.providers[0].user, false)
  assert.equal('documents' in detail.body.profile, false)
})
