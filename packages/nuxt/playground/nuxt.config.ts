export default defineNuxtConfig({
  modules: ['@nuxtjs/i18n', '@langgenlabs/auto-i18n-nuxt'],

  i18n: {
    defaultLocale: 'es',
    locales: [
      { code: 'es', name: 'Español' },
      { code: 'en', name: 'English' },
    ],
    langDir: 'i18n/locales',
  },

  autoI18n: {
    enabled: true,
    provider: 'openai',
  },
})
