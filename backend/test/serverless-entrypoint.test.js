const assert = require('node:assert/strict')
const { test } = require('node:test')
const mongoose = require('mongoose')
const app = require('../server')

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

test('connects MongoDB before handling API requests', async (t) => {
  const originalUri = process.env.MONGO_URI
  const originalConnect = mongoose.connect
  let connectCalls = 0
  process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/sahulat-test'
  mongoose.connect = async () => {
    connectCalls += 1
    return mongoose
  }

  t.after(() => {
    mongoose.connect = originalConnect
    if (originalUri === undefined) delete process.env.MONGO_URI
    else process.env.MONGO_URI = originalUri
  })

  const server = await listen(t)
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/not-a-route`)
  assert.equal(response.status, 404)
  assert.equal(connectCalls, 1)
})
