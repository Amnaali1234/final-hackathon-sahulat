const assert = require('node:assert/strict')
const { test } = require('node:test')
const mongoose = require('mongoose')
const connectDB = require('../config/db')

test('requires MongoDB configuration instead of silently skipping the connection', async () => {
  const originalUri = process.env.MONGO_URI
  delete process.env.MONGO_URI

  try {
    await assert.rejects(connectDB(), /MONGO_URI is required/)
  } finally {
    if (originalUri === undefined) delete process.env.MONGO_URI
    else process.env.MONGO_URI = originalUri
  }
})

test('propagates MongoDB connection failures to the startup caller', async () => {
  const originalUri = process.env.MONGO_URI
  const originalConnect = mongoose.connect
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/sahulat-test'
  mongoose.connect = async () => { throw new Error('connection refused') }

  try {
    await assert.rejects(connectDB(), /connection refused/)
  } finally {
    mongoose.connect = originalConnect
    if (originalUri === undefined) delete process.env.MONGO_URI
    else process.env.MONGO_URI = originalUri
  }
})
