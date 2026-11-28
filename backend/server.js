import express from 'express'
import mongoose from 'mongoose'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { Student, Course, Enrollment } from './models.js'

const app = express()
const api = express.Router()
const dist = fileURLToPath(new URL('../frontend/dist/', import.meta.url))
app.use(express.json({ limit: '16kb' }))
app.use('/api', api)

function fail(status, message) {
  return Object.assign(new Error(message), { status })
}

function fields(body, names) {
  const result = {}
  for (const name of names) {
    if (typeof body?.[name] !== 'string' || !body[name].trim()) {
      throw fail(400, 'Fill in every required field.')
    }
    result[name] = body[name].trim()
  }
  return result
}

async function requireRecord(model, key) {
  if (!mongoose.isObjectIdOrHexString(key)) throw fail(400, 'Invalid record identifier.')
  const record = await model.findById(key)
  if (!record) throw fail(404, model.modelName + ' no longer exists.')
  return record
}

// Standalone MongoDB has no multi-document transactions. In this single-server
// app, order enrollments and deletions so that a delete cannot race an insert.
let pending = Promise.resolve()
function inOrder(work) {
  const result = pending.then(work)
  pending = result.catch(() => {})
  return result
}

function directory(route, model, keys, reference, sortBy) {
  api.get(route, async (_req, res) => {
    res.json(await model.find().sort(sortBy).lean())
  })
  api.post(route, async (req, res) => {
    res.status(201).json(await model.create(fields(req.body, keys)))
  })
  api.delete(route + '/:key', async (req, res) => {
    await inOrder(async () => {
      const record = await requireRecord(model, req.params.key)
      // Children first: even an interrupted delete cannot leave dangling references.
      await Enrollment.deleteMany({ [reference]: record._id })
      await record.deleteOne()
    })
    res.json({ message: model.modelName + ' deleted.' })
  })
}

directory('/students', Student, ['name', 'id', 'phone', 'zip'], 'student', { name: 1, id: 1 })
directory('/courses', Course, ['id', 'name'], 'course', { id: 1 })

api.post('/enrollments', async (req, res) => {
  const { student, course } = fields(req.body, ['student', 'course'])
  const enrollment = await inOrder(async () => {
    await Promise.all([requireRecord(Student, student), requireRecord(Course, course)])
    return Enrollment.create({ student, course })
  })
  res.status(201).json(enrollment)
})

api.get('/courses/:key/students', async (req, res) => {
  const course = await requireRecord(Course, req.params.key)
  const ids = await Enrollment.distinct('student', { course: course._id })
  res.json(await Student.find({ _id: { $in: ids } }).sort({ name: 1, id: 1 }).lean())
})

api.use((_req, res) => res.status(404).json({ error: 'API route not found.' }))
app.use(express.static(dist))
app.get(['/', '/students', '/courses', '/enrollments'], (_req, res) => {
  res.sendFile(path.join(dist, 'index.html'))
})
app.use((err, _req, res, _next) => {
  if (err.code === 11000) {
    const message = err.keyPattern?.course ? 'This student is already enrolled in this course.' : 'That ID is already in use.'
    return res.status(409).json({ error: message })
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' })
  if (err.name === 'ValidationError') return res.status(400).json({ error: err.message })
  if (err.status) return res.status(err.status).json({ error: err.message })
  if (mongoose.connection.readyState !== 1 || /Mongo(Network|ServerSelection)/.test(err.name)) {
    return res.status(503).json({ error: 'Database unavailable. Please try again.' })
  }
  console.error(err)
  res.status(500).json({ error: 'Could not complete the request.' })
})

try {
  if (!existsSync(path.join(dist, 'index.html'))) throw new Error('Run npm run build before starting the server.')
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env.')
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000, bufferCommands: false })
  await Promise.all([Student.init(), Course.init(), Enrollment.init()])
  const port = Number(process.env.PORT || 3000)
  const server = app.listen(port, () => console.log('Registrar is running at http://localhost:' + port))
  server.on('error', async err => {
    console.error('Server startup failed:', err.message)
    await mongoose.disconnect()
    process.exitCode = 1
  })
  function stop() {
    server.close(() => mongoose.disconnect())
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
} catch (err) {
  console.error('Startup failed:', err.message)
  await mongoose.disconnect()
  process.exitCode = 1
}
