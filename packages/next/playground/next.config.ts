import { withAutoTranslate } from '@langgenlabs/auto-i18n-next'

export default withAutoTranslate(
  {
    // Next.js config
  },
  {
    enabled: true,
    provider: 'openai',
    sourceLocale: 'es',
    targetLocales: [
      { code: 'en', name: 'English' },
    ],
    outputPath: 'messages',
  },
)
