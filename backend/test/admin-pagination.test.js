const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const adminRoutes = require('../routes/admin')

function request(port, path, token) {
  return new Promise((resolve, reject) => {
    const call = http.get({
      hostname: '127.0.0.1',
      port,
      path,
      headers: { Authorization: `Bearer ${token}` },
    }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    call.on('error', reject)
  })
}

test('admin user search escapes patterns and returns page metadata', async (t) => {
  const originalSecret = process.env.JWT_SECRET
  const originals = { findById: User.findById, find: User.find, count: User.countDocuments }
  process.env.JWT_SECRET = 'test-secret-with-sufficient-entropy'
  const adminId = '507f1f77bcf86cd799439011'
  let filter
  let skip
  User.findById = async () => ({ _id: adminId, role: 'admin', active: true })
  User.find = (query) => {
    filter = query
    return {
      sort() { return this },
      skip(value) { skip = value; return this },
      limit: async () => [{ _id: '507f1f77bcf86cd799439012', name: 'Test' }],
    }
  }
  User.countDocuments = async () => 21

  const app = express()
  app.use('/admin', adminRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    User.findById = originals.findById
    User.find = originals.find
    User.countDocuments = originals.count
    if (originalSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = originalSecret
  })

  const token = jwt.sign({ sub: adminId }, process.env.JWT_SECRET)
  const response = await request(server.address().port, '/admin/users?search=a.*&page=2&limit=10', token)
  assert.equal(response.status, 200)
  assert.equal(filter.$or[0].name.source, 'a\\.\\*')
  assert.equal(skip, 10)
  assert.deepEqual(response.body.pagination, { page: 2, limit: 10, total: 21, totalPages: 3 })
})
