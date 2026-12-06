const assert = require('node:assert/strict')
const http = require('node:http')
const { test } = require('node:test')
const express = require('express')
const authRoutes = require('../routes/auth')

function postJson(port, path, body) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }, (response) => {
      let payload = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => { payload += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(payload) }))
    })
    request.on('error', reject)
    request.end(JSON.stringify(body))
  })
}

test('public registration cannot create admins and admin setup requires an invite', async (t) => {
  const originalInviteCode = process.env.ADMIN_INVITE_CODE
  process.env.ADMIN_INVITE_CODE = 'test-private-invite'

  const app = express()
  app.use(express.json())
  app.use('/auth', authRoutes)
  const server = http.createServer(app)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    if (originalInviteCode === undefined) delete process.env.ADMIN_INVITE_CODE
    else process.env.ADMIN_INVITE_CODE = originalInviteCode
  })

  const port = server.address().port
  const registration = {
    name: 'Test Admin',
    email: 'admin@example.test',
    phone: '03000000000',
    password: 'valid-password',
    confirmPassword: 'valid-password',
    role: 'admin',
  }
  const publicAttempt = await postJson(port, '/auth/register', registration)
  assert.equal(publicAttempt.status, 400)

  const inviteAttempt = await postJson(port, '/auth/register-admin', {
    ...registration,
    inviteCode: 'incorrect-invite',
  })
  assert.equal(inviteAttempt.status, 403)
})
