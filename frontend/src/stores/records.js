import { ref } from 'vue'
import { defineStore } from 'pinia'

export async function request(path, method = 'GET', body) {
  let response
  try {
    response = await fetch('/api/' + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'The request failed. Please try again.')
  return data
}

export const useRecords = defineStore('records', () => {
  const students = ref([])
  const courses = ref([])
  const collections = { students, courses }

  async function load(kind) {
    collections[kind].value = await request(kind)
  }
  async function add(kind, values) {
    const row = await request(kind, 'POST', values)
    const sortKey = kind === 'students' ? 'name' : 'id'
    collections[kind].value = [...collections[kind].value, row].sort((a, b) => a[sortKey].localeCompare(b[sortKey]))
  }
  async function remove(kind, key) {
    await request(kind + '/' + key, 'DELETE')
    collections[kind].value = collections[kind].value.filter(row => row._id !== key)
  }
  return { students, courses, load, add, remove }
})
