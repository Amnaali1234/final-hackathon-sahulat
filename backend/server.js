require('dotenv').config()

const http = require('http')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const { Server } = require('socket.io')
const connectDB = require('./config/db')
const authenticateSocket = require('./utils/socketAuth')

const PORT = process.env.PORT || 5000
const configuredClientOrigins = (process.env.CLIENT_URL || (process.env.VERCEL === '1' ? '' : 'http://localhost:5173'))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
if (process.env.VERCEL === '1') configuredClientOrigins.push('https://final-hackathon-sahulat.vercel.app')
const CLIENT_ORIGINS = [...new Set(configuredClientOrigins)]

const app = express()
app.use(helmet({ crossOriginResourcePolicy: false }))
app.use(express.json({ limit: '1mb' }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }))

app.use(
  cors({
    origin: CLIENT_ORIGINS,
    credentials: true,
  }),
)

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})
app.use('/api', async (_req, _res, next) => {
  try {
    await connectDB()
    next()
  } catch (error) {
    next(error)
  }
})
app.use('/api/auth', require('./routes/auth'))
app.use('/api/services', require('./routes/services'))
app.use('/api/categories', require('./routes/categories'))
app.use('/api/providers', require('./routes/providers'))
app.use('/api/reviews', require('./routes/reviews'))
app.use('/api/bookings', require('./routes/bookings'))
app.use('/api/wallet', require('./routes/wallet'))
app.use('/api/notifications', require('./routes/notifications'))
app.use('/api/admin', require('./routes/admin'))
app.use('/api/users', require('./routes/users'))
app.use((error, _req, res, _next) => {
  console.error(error)
  res.status(error.status || 500).json({ message: error.message || 'Server error' })
})

const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGINS,
  },
})

app.set('io', io)
io.use(authenticateSocket)

io.on('connection', (socket) => {
  socket.join(`user:${socket.userId}`)
  socket.join(`role:${socket.userRole}`)
})

async function start() {
  await connectDB()
  server.listen(PORT, () => {
    console.log(`SAHULAT API listening on http://localhost:${PORT}`)
  })
}

if (require.main === module) {
  start().catch((error) => {
    console.error('SAHULAT API could not start:', error)
    process.exitCode = 1
  })
}

module.exports = app
