<template>
  <div>
    <h1>{{ $t('Bienvenido a auto-i18n') }}</h1>
    <p>{{ $t('Este es un playground para probar traducciones automáticas') }}</p>
    <p>{{ $t('Hola {name}, tienes {count} mensajes', { name: 'Dilver', count: 5 }) }}</p>

    <div>
      <button @click="setLocale('es')">Español</button>
      <button @click="setLocale('en')">English</button>
    </div>

    <p>Locale: {{ locale }}</p>
  </div>
</template>

<script setup lang="ts">
const { locale, setLocale, t: $t } = useI18n()
</script>
