<script setup>
defineProps({ rows: Array, columns: Array, label: String, canDelete: Boolean, busy: Boolean })
defineEmits(['remove'])
</script>
<template>
  <div class="table-wrap" tabindex="0" :aria-label="label" role="region">
    <table :aria-label="label">
      <thead><tr>
        <th v-for="column in columns" :key="column.key" scope="col">{{ column.label }}</th>
        <th v-if="canDelete" scope="col"><span class="sr-only">Actions</span></th>
      </tr></thead>
      <tbody><tr v-for="row in rows" :key="row._id">
        <td v-for="column in columns" :key="column.key">{{ row[column.key] }}</td>
        <td v-if="canDelete"><button class="delete" type="button" :disabled="busy" :aria-label="'Delete ' + row.name" @click="$emit('remove', row)">Delete</button></td>
      </tr></tbody>
    </table>
  </div>
</template>
