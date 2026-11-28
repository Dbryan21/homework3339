<script setup>
const sections = ['Students', 'Courses', 'Enrollments']
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <header class="topbar">
    <div class="nav-inner">
      <RouterLink class="brand" to="/students" aria-label="Registrar home">
        <span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>
        Registrar
      </RouterLink>
      <nav aria-label="Main navigation">
        <RouterLink v-for="section in sections" :key="section" :to="'/' + section.toLowerCase()">{{ section }}</RouterLink>
      </nav>
    </div>
  </header>
  <main id="main" tabindex="-1"><RouterView :key="$route.path" /></main>
</template>
