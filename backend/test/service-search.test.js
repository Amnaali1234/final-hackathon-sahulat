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

  const response = await request(server.address().port, '/services?search=AC%20Service&category=Home%20Services&minPrice=500&maxPrice=2000&sort=price-low&page=2&limit=5')
  assert.equal(response.status, 200)
  assert.equal(queryFilter.category, 'Home Services')
  assert.equal(queryFilter.$or[0].name.source, '(?=.*AC)(?=.*Service).*')
  assert.equal(queryFilter.$or[0].name.flags, 'i')
  assert.deepEqual(queryFilter.basePrice, { $gte: 500, $lte: 2000 })
  assert.deepEqual(querySort, { basePrice: 1, name: 1 })
  assert.equal(querySkip, 5)
  assert.equal(queryLimit, 5)
  assert.deepEqual(response.body.pagination, { page: 2, limit: 5, total: 11, totalPages: 3 })
  const topRated = await request(server.address().port, '/services?sort=rating')
  assert.equal(topRated.status, 200)
  assert.deepEqual(querySort, { ratingAverage: -1, ratingCount: -1, name: 1 })

  const invalid = await request(server.address().port, '/services?minPrice=2000&maxPrice=500')
  assert.equal(invalid.status, 400)
  const repeatedPage = await request(server.address().port, '/services?page=1&page=2')
  assert.equal(repeatedPage.status, 400)
  const invalidPrice = await request(server.address().port, '/services?minPrice=abc')
  assert.equal(invalidPrice.status, 400)
  const invalidId = await request(server.address().port, '/services/not-an-object-id')
  assert.equal(invalidId.status, 400)
})

test('service detail lookup returns the active service by its id', async (t) => {
  const originalFindOne = Service.findOne
  let query
  Service.findOne = async (filter) => {
    query = filter
    return { _id: '507f1f77bcf86cd799439011', name: 'AC Repair & Service' }
  }
  const app = express()
  app.use('/services', serviceRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    Service.findOne = originalFindOne
  })

  const response = await request(server.address().port, '/services/507f1f77bcf86cd799439011')
  assert.equal(response.status, 200)
  assert.equal(response.body.service.name, 'AC Repair & Service')
  assert.deepEqual(query, { _id: '507f1f77bcf86cd799439011', active: true })
})
