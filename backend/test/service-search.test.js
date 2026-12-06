const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const Service = require('../models/Service')
const serviceRoutes = require('../routes/services')

function request(port, path) {
  return new Promise((resolve, reject) => {
    const call = http.get({ hostname: '127.0.0.1', port, path }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    call.on('error', reject)
  })
}

test('service search applies category, price, sorting, and bounded pagination', async (t) => {
  const originalFind = Service.find
  const originalCount = Service.countDocuments
  let queryFilter
  let querySort
  let querySkip
  let queryLimit
  Service.find = (filter) => {
    queryFilter = filter
    return {
      sort(value) { querySort = value; return this },
      skip(value) { querySkip = value; return this },
      limit(value) { queryLimit = value; return Promise.resolve([{ name: 'Window Cleaning' }]) },
    }
  }
  Service.countDocuments = async () => 11
  const app = express()
  app.use('/services', serviceRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    Service.find = originalFind
    Service.countDocuments = originalCount
  })

  const response = await request(server.address().port, '/services?search=window&category=Home%20Services&minPrice=500&maxPrice=2000&sort=price-low&page=2&limit=5')
  assert.equal(response.status, 200)
  assert.equal(queryFilter.category, 'Home Services')
  assert.deepEqual(queryFilter.basePrice, { $gte: 500, $lte: 2000 })
  assert.deepEqual(querySort, { basePrice: 1, name: 1 })
  assert.equal(querySkip, 5)
  assert.equal(queryLimit, 5)
  assert.deepEqual(response.body.pagination, { page: 2, limit: 5, total: 11, totalPages: 3 })

  const invalid = await request(server.address().port, '/services?minPrice=2000&maxPrice=500')
  assert.equal(invalid.status, 400)
})
