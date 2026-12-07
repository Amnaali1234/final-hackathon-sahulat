const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const { test } = require('node:test')
const path = require('node:path')
const fs = require('node:fs/promises')
const mongoose = require('mongoose')
const Service = require('../models/Service')
const app = require('../server')
const upload = require('../middleware/upload')

async function listen(t) {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  await new Promise((resolve) => server.once('listening', resolve))
  return server
}

test('exports the Express app as the Vercel entrypoint', async (t) => {
  assert.equal(typeof app, 'function')

  const server = await listen(t)
  const response = await fetch(`http://127.0.0.1:${server.address().port}/health`)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })

  for (const path of ['/', '/favicon.ico']) {
    const rootResponse = await fetch(`http://127.0.0.1:${server.address().port}${path}`)
    assert.equal(rootResponse.status, 404)
  }
})

test('imports upload middleware and the serverless app without filesystem or Cloudinary configuration', () => {
  const env = { ...process.env, VERCEL: '1' }
  delete env.CLOUDINARY_CLOUD_NAME
  delete env.CLOUDINARY_API_KEY
  delete env.CLOUDINARY_API_SECRET
  const script = `
    const fs = require('node:fs')
    const fail = () => { throw new Error('upload middleware accessed the filesystem during import') }
    fs.mkdir = fail
    fs.mkdirSync = fail
    require('./middleware/upload')
    if (typeof require('./server') !== 'function') throw new Error('serverless app was not exported')
  `
  execFileSync(process.execPath, ['-e', script], {
    cwd: path.join(__dirname, '..'),
    env,
    stdio: 'pipe',
  })
})

test('allows the production frontend origin through Vercel CORS', () => {
  const env = { ...process.env, VERCEL: '1', CLIENT_URL: 'http://localhost:5173' }
  const script = `
    const assert = require('node:assert/strict')
    const app = require('./server')
    const origin = 'https://final-hackathon-sahulat.vercel.app'
    const server = app.listen(0, '127.0.0.1', async () => {
      try {
        const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/login', {
          method: 'OPTIONS',
          headers: {
            Origin: origin,
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'content-type',
          },
        })
        assert.equal(response.status, 204)
        assert.equal(response.headers.get('access-control-allow-origin'), origin)
      } catch (error) {
        console.error(error)
        process.exitCode = 1
      } finally {
        server.close()
      }
    })
  `
  execFileSync(process.execPath, ['-e', script], {
    cwd: path.join(__dirname, '..'),
    env,
    stdio: 'pipe',
    timeout: 10000,
  })
})

test('connects MongoDB before handling API requests', async (t) => {
  const originalUri = process.env.MONGO_URI
  const originalConnect = mongoose.connect
  const originalFind = Service.find
  const originalCountDocuments = Service.countDocuments
  let connectCalls = 0
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/sahulat-test'
  mongoose.connect = async () => {
    connectCalls += 1
    return mongoose
  }
  Service.find = () => ({
    sort() { return this },
    skip() { return this },
    limit() { return Promise.resolve([]) },
  })
  Service.countDocuments = async () => 0

  t.after(() => {
    mongoose.connect = originalConnect
    Service.find = originalFind
    Service.countDocuments = originalCountDocuments
    if (originalUri === undefined) delete process.env.MONGO_URI
    else process.env.MONGO_URI = originalUri
  })

  const server = await listen(t)
  const servicesResponse = await fetch(`http://127.0.0.1:${server.address().port}/api/services`)
  assert.equal(servicesResponse.status, 200)
  assert.deepEqual((await servicesResponse.json()).services, [])
  assert.equal(connectCalls, 1)

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/not-a-route`)
  assert.equal(response.status, 404)
  assert.equal(connectCalls, 2)
})

test('reports missing Cloudinary configuration on uploads without preventing server startup', async (t) => {
  const originalVercel = process.env.VERCEL
  const originalCloudName = process.env.CLOUDINARY_CLOUD_NAME
  const originalApiKey = process.env.CLOUDINARY_API_KEY
  const originalApiSecret = process.env.CLOUDINARY_API_SECRET
  process.env.VERCEL = '1'
  delete process.env.CLOUDINARY_CLOUD_NAME
  delete process.env.CLOUDINARY_API_KEY
  delete process.env.CLOUDINARY_API_SECRET

  const express = require('express')
  const uploadApp = express()
  uploadApp.post('/upload', upload.single('document'), (_req, res) => res.sendStatus(204))
  uploadApp.use((error, _req, res, _next) => {
    res.status(error.status || 500).json({ message: error.message })
  })
  const server = uploadApp.listen(0, '127.0.0.1')
  t.after(() => {
    if (originalVercel === undefined) delete process.env.VERCEL
    else process.env.VERCEL = originalVercel
    if (originalCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME
    else process.env.CLOUDINARY_CLOUD_NAME = originalCloudName
    if (originalApiKey === undefined) delete process.env.CLOUDINARY_API_KEY
    else process.env.CLOUDINARY_API_KEY = originalApiKey
    if (originalApiSecret === undefined) delete process.env.CLOUDINARY_API_SECRET
    else process.env.CLOUDINARY_API_SECRET = originalApiSecret
    return new Promise((resolve) => server.close(resolve))
  })
  await new Promise((resolve) => server.once('listening', resolve))

  const form = new FormData()
  form.append('document', new Blob(['document'], { type: 'application/pdf' }), 'document.pdf')
  const response = await fetch(`http://127.0.0.1:${server.address().port}/upload`, {
    method: 'POST',
    body: form,
  })
  assert.equal(response.status, 503)
  assert.match((await response.json()).message, /CLOUDINARY_CLOUD_NAME.*CLOUDINARY_API_KEY.*CLOUDINARY_API_SECRET/)
})

test('stores valid uploads locally during development', async (t) => {
  const originalVercel = process.env.VERCEL
  const originalNodeEnv = process.env.NODE_ENV
  delete process.env.VERCEL
  process.env.NODE_ENV = 'development'

  const express = require('express')
  const uploadApp = express()
  uploadApp.post('/upload', upload.single('document'), (req, res) => {
    res.status(201).json({ filename: req.file.filename })
  })
  uploadApp.use((error, _req, res, _next) => {
    res.status(400).json({ message: error.message })
  })
  const server = uploadApp.listen(0, '127.0.0.1')
  let uploadedFile
  t.after(async () => {
    if (originalVercel === undefined) delete process.env.VERCEL
    else process.env.VERCEL = originalVercel
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = originalNodeEnv
    await new Promise((resolve) => server.close(resolve))
    if (uploadedFile) await fs.unlink(path.join(__dirname, '..', 'uploads', 'providers', uploadedFile))
  })
  await new Promise((resolve) => server.once('listening', resolve))

  const form = new FormData()
  form.append('document', new Blob(['image'], { type: 'image/png' }), 'document.png')
  const response = await fetch(`http://127.0.0.1:${server.address().port}/upload`, {
    method: 'POST',
    body: form,
  })
  assert.equal(response.status, 201)
  const body = await response.json()
  uploadedFile = body.filename
  assert.match(uploadedFile, /\.png$/)
})
