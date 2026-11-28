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
const submitted = ref('')
const term = computed(() => submitted.value.trim().toLowerCase())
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
    search.value = submitted.value = ''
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
  <section v-if="isStudents">
    <h1>Search for a Student</h1>
    <form @submit.prevent="submitted = search">
      <label>Student Name: <input v-model="search" type="search"></label>
      <button>Search</button>
    </form>
  </section>
  <section>
    <h1>{{ isStudents ? 'Add a Student' : 'Add a Course' }}</h1>
    <form @submit.prevent="save">
      <label v-for="field in columns" :key="field.key" class="field">{{ field.key === 'id' ? (isStudents ? 'ID' : 'Class ID') : (!isStudents ? 'Class Name' : field.label) }}:
        <input :id="'add-' + field.key" v-model.trim="values[field.key]" :type="field.type || 'text'" required>
      </label>
      <button :disabled="busy || loading || !!loadError">Add {{ isStudents ? 'Student' : 'Course' }}</button>
    </form>
    <Feedback :error="error" :success="success" />
  </section>
  <section>
    <component :is="isStudents ? 'h2' : 'h1'">{{ isStudents ? 'Result:' : 'Courses List' }}</component>
    <button v-if="!isStudents" :disabled="loading" @click="load">List Courses</button>
    <p v-if="loading" role="status">Loading {{ kind }}…</p>
    <div v-else-if="loadError"><Feedback :error="loadError" /><button @click="load">Retry</button></div>
    <template v-else>
      <RecordTable :rows="rows" :columns="columns" :label="title" can-delete :busy="busy" @remove="remove" />
      <p v-if="!rows.length" role="status">{{ term ? 'No matches found' : 'No ' + kind + ' yet' }}</p>
    </template>
  </section>
</template>
