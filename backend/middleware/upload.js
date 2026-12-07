const multer = require('multer')
const path = require('path')
const fs = require('fs')
const cloudinary = require('cloudinary').v2

const directory = path.join(__dirname, '..', 'uploads', 'providers')
const localStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdir(directory, { recursive: true }, (error) => cb(error, directory))
  },
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
})

const cloudStorage = {
  _handleFile: (_req, file, cb) => {
    const config = {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    }
    if (!config.cloud_name || !config.api_key || !config.api_secret) {
      const error = new Error('Cloudinary storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.')
      error.status = 503
      return cb(error)
    }

    cloudinary.config(config)
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'sahulat/providers', resource_type: 'auto' },
      (error, result) => {
        if (error) return cb(error)
        if (!result?.secure_url) return cb(new Error('Cloudinary did not return a stored document URL'))
        cb(null, {
          filename: result.secure_url,
          path: result.secure_url,
          size: result.bytes,
          cloudinaryPublicId: result.public_id,
          cloudinaryResourceType: result.resource_type,
        })
      },
    )
    file.stream.pipe(stream)
  },
  _removeFile: (_req, file, cb) => {
    if (!file.cloudinaryPublicId) return cb(null)
    cloudinary.uploader.destroy(
      file.cloudinaryPublicId,
      { resource_type: file.cloudinaryResourceType },
      cb,
    )
  },
}

const storage = {
  _handleFile: (req, file, cb) => {
    if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
      return cloudStorage._handleFile(req, file, cb)
    }
    localStorage._handleFile(req, file, cb)
  },
  _removeFile: (req, file, cb) => {
    if (file.cloudinaryPublicId) return cloudStorage._removeFile(req, file, cb)
    localStorage._removeFile(req, file, cb)
  },
}

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.mimetype)) return cb(new Error('Only PDF, JPG and PNG files are allowed'))
    cb(null, true)
  },
})

module.exports = upload
