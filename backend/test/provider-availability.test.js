const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const Availability = require('../models/Availability')
const ProviderProfile = require('../models/ProviderProfile')
const User = require('../models/User')
const providerRoutes = require('../routes/providers')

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

test('provider availability saves validated non-overlapping slots only for approved providers', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originalFindUser = User.findById
  const originalFindProfile = ProviderProfile.findOne
  const originalUpsert = Availability.findOneAndUpdate
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'
  const userId = '507f1f77bcf86cd799439011'
  let savedFilter
  let savedDocument
  let upsertCalls = 0
  User.findById = async () => ({ _id: userId, role: 'provider', active: true })
  ProviderProfile.findOne = async () => ({ _id: '507f1f77bcf86cd799439012', verificationStatus: 'approved' })
  Availability.findOneAndUpdate = async (filter, update) => {
    upsertCalls += 1
    savedFilter = filter
    savedDocument = update.$set
    return { ...filter, ...update.$set }
  }

  const app = express()
  app.use(express.json())
  app.use('/providers', providerRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originalFindUser
    ProviderProfile.findOne = originalFindProfile
    Availability.findOneAndUpdate = originalUpsert
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: userId }, process.env.JWT_SECRET)
  const port = server.address().port
  const invalid = await request(port, '/providers/availability', {
    method: 'PUT',
    token,
    body: { date: '2026-07-14', slots: [{ start: '09:00', end: '12:00' }, { start: '11:00', end: '13:00' }] },
  })
  assert.equal(invalid.status, 400)
  assert.equal(upsertCalls, 0)

  const saved = await request(port, '/providers/availability', {
    method: 'PUT',
    token,
    body: { date: '2026-07-14', slots: [{ start: '09:00', end: '12:00' }, { start: '13:00', end: '17:00' }] },
  })
  assert.equal(saved.status, 200)
  assert.equal(upsertCalls, 1)
  assert.equal(savedFilter.date.toISOString(), '2026-07-14T00:00:00.000Z')
  assert.equal(savedDocument.slots.length, 2)
})
