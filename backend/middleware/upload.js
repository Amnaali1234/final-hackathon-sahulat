const multer = require('multer')
const path = require('path')
const fs = require('fs')

const directory = path.join(__dirname, '..', 'uploads', 'providers')
fs.mkdirSync(directory, { recursive: true })
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, directory),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
})
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)) return cb(new Error('Only PDF, JPG and PNG files are allowed'))
    cb(null, true)
  },
})
module.exports = upload
