<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRecords } from '../stores/records.js'
import { studentFields, courseFields } from '../fields.js'
import Feedback from '../components/Feedback.vue'
import RecordTable from '../components/RecordTable.vue'

const props = defineProps({ kind: { type: String, required: true } })
const isStudents = props.kind === 'students'
const noun = isStudents ? 'student' : 'course'
const title = isStudents ? 'Students' : 'Courses'
const columns = isStudents ? studentFields : courseFields
const records = useRecords()
const values = reactive({})
const search = ref('')
const term = computed(() => search.value.trim().toLowerCase())
const rows = computed(() => records[props.kind].filter(row =>
  !term.value || [row.name, row.id].some(value => value.toLowerCase().includes(term.value))
))
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const error = ref('')
const success = ref('')

async function load() {
  loading.value = true
  loadError.value = ''
  try { await records.load(props.kind) }
  catch (err) { loadError.value = err.message }
  finally { loading.value = false }
}
onMounted(load)

async function save() {
  busy.value = true
  error.value = success.value = ''
  try {
    await records.add(props.kind, values)
    success.value = 'Added ' + values.name.trim() + '.'
    for (const column of columns) values[column.key] = ''
    search.value = ''
  } catch (err) { error.value = err.message }
  finally { busy.value = false }
}

async function remove(row) {
  if (!window.confirm('Delete ' + row.name + ' and all associated enrollments?')) return
  busy.value = true
  error.value = success.value = ''
  try {
    await records.remove(props.kind, row._id)
    success.value = 'Deleted ' + row.name + '.'
  } catch (err) { error.value = err.message }
  finally { busy.value = false }
}
</script>
<template>
  <div class="page-head"><h1>{{ title }}</h1>
    <p>{{ isStudents ? 'Find student contact details and manage registration records.' : 'Maintain the course catalog used for enrollment.' }}</p>
  </div>
  <Feedback :error="error" :success="success" />
  <div class="layout">
    <section class="card directory">
      <header class="card-head"><h2>{{ isStudents ? 'Student directory' : 'Course catalog' }}</h2>
        <span v-if="!loading && !loadError" class="count">{{ records[kind].length }} total</span>
      </header>
      <label class="search" :for="kind + '-search'">Search by {{ isStudents ? 'name or student ID' : 'course name or ID' }}
        <input :id="kind + '-search'" v-model="search" type="search" :placeholder="isStudents ? 'Find a student…' : 'Find a course…'">
      </label>
      <p v-if="loading" class="empty" role="status">Loading {{ kind }}…</p>
      <div v-else-if="loadError" class="empty"><Feedback :error="loadError" /><button class="secondary" @click="load">Retry</button></div>
      <RecordTable v-else-if="rows.length" :rows="rows" :columns="columns" :label="title" can-delete :busy="busy" @remove="remove" />
      <div v-else class="empty" role="status"><strong>{{ term ? 'No matches found' : 'No ' + kind + ' yet' }}</strong>
        <span>{{ term ? 'Try a different name or ID.' : 'Add a ' + noun + ' to see the record here.' }}</span>
      </div>
    </section>
    <section class="card form-card">
      <h2>Add a {{ noun }}</h2>
      <form @submit.prevent="save">
        <label v-for="field in columns" :key="field.key" :for="'add-' + field.key">{{ field.label }}
          <input :id="'add-' + field.key" v-model.trim="values[field.key]" :type="field.type || 'text'" :placeholder="field.hint" required>
        </label>
        <button class="primary" :disabled="busy || loading || !!loadError">Add {{ noun }}</button>
      </form>
    </section>
  </div>
</template>
