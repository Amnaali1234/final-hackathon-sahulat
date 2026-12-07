const mongoose = require('mongoose')

let connectionPromise

async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection
  if (connectionPromise) return connectionPromise

  const uri = process.env.MONGO_URI

  if (!uri) {
    throw new Error('MONGO_URI is required')
  }

  connectionPromise = mongoose.connect(uri)
    .then(() => {
      console.log('MongoDB connected')
      return mongoose.connection
    })
    .finally(() => {
      connectionPromise = undefined
    })

  return connectionPromise
}

module.exports = connectDB
