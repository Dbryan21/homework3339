import mongoose from 'mongoose'

const text = { type: String, required: true, trim: true }
const options = { versionKey: false }
const studentSchema = new mongoose.Schema({
  name: text,
  id: { ...text, unique: true },
  phone: text,
  zip: text
}, options)
const courseSchema = new mongoose.Schema({
  id: { ...text, uppercase: true, unique: true },
  name: text
}, options)
const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true }
}, options)
enrollmentSchema.index({ course: 1, student: 1 }, { unique: true })

export const Student = mongoose.model('Student', studentSchema)
export const Course = mongoose.model('Course', courseSchema)
export const Enrollment = mongoose.model('Enrollment', enrollmentSchema)
