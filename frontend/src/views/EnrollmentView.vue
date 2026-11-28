<script setup>
import { onMounted, ref, watch } from 'vue'
import { request, useRecords } from '../stores/records.js'
import { studentFields } from '../fields.js'
import Feedback from '../components/Feedback.vue'
import RecordTable from '../components/RecordTable.vue'

const records = useRecords()
const student = ref('')
const course = ref('')
const rosterCourse = ref('')
const roster = ref([])
const loading = ref(true)
const loadError = ref('')
const rosterError = ref('')
const rosterLoading = ref(false)
const saving = ref(false)
const success = ref('')
const error = ref('')
let rosterVersion = 0

async function load() {
  loading.value = true
  loadError.value = ''
  try { await Promise.all([records.load('students'), records.load('courses')]) }
  catch (err) { loadError.value = err.message }
  finally { loading.value = false }
}
onMounted(load)

async function loadRoster(key) {
  const version = ++rosterVersion
  roster.value = []
  rosterError.value = ''
  rosterLoading.value = Boolean(key)
  if (!key) return
  try {
    const list = await request('courses/' + key + '/students')
    if (version === rosterVersion) roster.value = list
  } catch (err) {
    if (version === rosterVersion) rosterError.value = err.message
  } finally {
    if (version === rosterVersion) rosterLoading.value = false
  }
}
watch(rosterCourse, loadRoster)

async function enroll() {
  saving.value = true
  error.value = success.value = ''
  try {
    await request('enrollments', 'POST', { student: student.value, course: course.value })
    const person = records.students.find(row => row._id === student.value)
    const subject = records.courses.find(row => row._id === course.value)
    success.value = person.name + ' enrolled in ' + subject.id + '.'
    if (rosterCourse.value === course.value) await loadRoster(course.value)
    else rosterCourse.value = course.value
  } catch (err) { error.value = err.message }
  finally { saving.value = false }
}
</script>
<template>
  
  <Feedback :error="error" :success="success" />
  <p v-if="loading" class="card empty" role="status">Loading students and courses…</p>
  <div v-else-if="loadError" class="card empty"><Feedback :error="loadError" /><button class="secondary" @click="load">Retry</button></div>
  <div v-else class="layout">
    <section class="card form-card"><h1>Enroll Student in Course</h1>
      <form @submit.prevent="enroll">
        <label class="field" for="enroll-student">Select Student:
          <select id="enroll-student" v-model="student" required :disabled="saving || !records.students.length">
            <option value="" disabled>Select a student</option>
            <option v-for="row in records.students" :key="row._id" :value="row._id">{{ row.name }} · {{ row.id }}</option>
          </select>
        </label>
        <label class="field" for="enroll-course">Select Course:
          <select id="enroll-course" v-model="course" required :disabled="saving || !records.courses.length">
            <option value="" disabled>Select a course</option>
            <option v-for="row in records.courses" :key="row._id" :value="row._id">{{ row.id }} · {{ row.name }}</option>
          </select>
        </label>
        <p v-if="!records.students.length || !records.courses.length" class="hint">Enrollment requires an existing <RouterLink to="/students">student</RouterLink> and <RouterLink to="/courses">course</RouterLink>.</p>
        <button class="primary" :disabled="saving || !student || !course">{{ saving ? 'Enrolling…' : 'Enroll student' }}</button>
      </form>
    </section>
    <section class="card directory">
      <header class="card-head"><h2>Students in Course</h2>
        <span v-if="rosterCourse && !rosterLoading && !rosterError" class="count">{{ roster.length }} enrolled</span>
      </header>
      <label class="search" for="roster-course">Select Course:
        <select id="roster-course" v-model="rosterCourse">
          <option value="">Select a course</option>
          <option v-for="row in records.courses" :key="row._id" :value="row._id">{{ row.id }} · {{ row.name }}</option>
        </select>
      </label>
      <button :disabled="!rosterCourse" @click="loadRoster(rosterCourse)">List Students</button>
      <p v-if="rosterLoading" class="empty" role="status">Loading roster…</p>
      <div v-else-if="rosterError" class="empty"><Feedback :error="rosterError" /><button class="secondary" @click="loadRoster(rosterCourse)">Retry</button></div>
      <RecordTable v-else-if="roster.length" :rows="roster" :columns="studentFields" label="Enrolled students" />
      <div v-else class="empty" role="status"><strong>{{ rosterCourse ? 'No students enrolled' : 'Select a course to view its roster' }}</strong></div>
    </section>

  </div>
</template>
