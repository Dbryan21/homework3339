import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import DirectoryView from './views/DirectoryView.vue'
import EnrollmentView from './views/EnrollmentView.vue'
import './style.css'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/students' },
    { path: '/students', name: 'Students', component: DirectoryView, props: { kind: 'students' } },
    { path: '/courses', name: 'Courses', component: DirectoryView, props: { kind: 'courses' } },
    { path: '/enrollments', name: 'Enrollments', component: EnrollmentView }
  ]
})
router.afterEach(to => { document.title = to.name + ' | Registrar' })
createApp(App).use(createPinia()).use(router).mount('#app')
