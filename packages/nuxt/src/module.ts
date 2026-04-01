import type { AutoTranslateConfig, LocaleConfig, ProviderConfig, ProviderName } from '@langgenlabs/auto-i18n'
import { presets, translate } from '@langgenlabs/auto-i18n'
import { type NuxtModule, createResolver, defineNuxtModule } from '@nuxt/kit'

export interface NuxtAutoTranslateOptions {
  /** Enable/disable auto-translate */
  enabled: boolean
  /** LLM provider */
  provider: ProviderName
  /** Source locale code */
  defaultLocale?: string
  /** Target locales */
  locales: LocaleConfig[]
  /** Output path for translation files */
  outputPath?: string
  /** Backup path */
  backupPath?: string
  /** Paths to ignore during watch */
  ignorePaths?: string[]
  /** Folders to scan */
  targetFolders?: string[]
  /** Root files to scan */
  rootFiles?: string[]
  /** File extensions to scan */
  fileExtensions?: string[]
  /** Cache enabled */
  enableCache?: boolean
  /** Clean orphaned keys */
  cleanOrphaned?: boolean
  /** Create backups */
  backupBeforeClean?: boolean
  /** Max backups per locale */
  maxBackups?: number
  /** Provider configs */
  openai?: ProviderConfig
  anthropic?: ProviderConfig
  gemini?: ProviderConfig
  groq?: ProviderConfig
  ollama?: ProviderConfig
}

export type { NuxtAutoTranslateOptions as ModuleOptions }

let isRunning = false

const module: NuxtModule<NuxtAutoTranslateOptions> = defineNuxtModule<NuxtAutoTranslateOptions>({
  meta: {
    name: '@langgenlabs/auto-i18n-nuxt',
    configKey: 'autoI18n',
    compatibility: { nuxt: '>=3.0.0' },
  },
  defaults: {
    enabled: false,
    provider: 'openai',
    locales: [],
    outputPath: 'i18n/locales',
    targetFolders: [
      'assets',
      'components',
      'composables',
      'layouts',
      'middleware',
      'pages',
      'plugins',
      'store',
      'utils',
    ],
    rootFiles: [],
    fileExtensions: ['.vue', '.ts', '.js'],
    enableCache: true,
    cleanOrphaned: false,
    backupBeforeClean: true,
    maxBackups: 3,
  },

  async setup(options, nuxt) {
    if (!options.enabled) return

    // Auto-detect config from @nuxtjs/i18n
    const i18nConfig = (nuxt.options as Record<string, any>).i18n

    if (i18nConfig) {
      if (!options.defaultLocale && i18nConfig.defaultLocale) {
        options.defaultLocale = i18nConfig.defaultLocale
        console.log(`[auto-i18n-nuxt] Auto-detected defaultLocale: "${i18nConfig.defaultLocale}" from @nuxtjs/i18n`)
      }

      if (options.locales.length === 0 && Array.isArray(i18nConfig.locales)) {
        const defaultLocale = options.defaultLocale || i18nConfig.defaultLocale || 'es'

        options.locales = i18nConfig.locales
          .filter((locale: any) => {
            const code = typeof locale === 'string' ? locale : locale.code
            return code !== defaultLocale
          })
          .map((locale: any) => {
            if (typeof locale === 'string') return { code: locale, name: locale }
            return { code: locale.code, name: locale.name || locale.code, file: locale.file }
          })

        if (options.locales.length > 0) {
          const codes = options.locales.map((l) => l.code).join(', ')
          console.log(`[auto-i18n-nuxt] Auto-detected locales from @nuxtjs/i18n: [${codes}]`)
        }
      }

      if (!options.outputPath && i18nConfig.langDir) {
        options.outputPath = i18nConfig.langDir
        console.log(`[auto-i18n-nuxt] Auto-detected outputPath: "${i18nConfig.langDir}" from @nuxtjs/i18n langDir`)
      }
    }

    if (!options.defaultLocale) options.defaultLocale = 'es'

    if (options.locales.length === 0) {
      console.warn('[auto-i18n-nuxt] No locales configured (and could not detect from @nuxtjs/i18n). Module disabled.')
      return
    }

    const _resolver = createResolver(import.meta.url)

    // Resolve provider config from options + env vars
    const envPrefix = 'AUTO_I18N_'
    const providerConfigs: Record<string, ProviderConfig> = {
      openai: {
        apiKey: options.openai?.apiKey || process.env[`${envPrefix}OPENAI_KEY`],
        model: options.openai?.model || process.env[`${envPrefix}OPENAI_MODEL`] || 'gpt-4o-mini',
      },
      anthropic: {
        apiKey: options.anthropic?.apiKey || process.env[`${envPrefix}ANTHROPIC_KEY`],
        model: options.anthropic?.model || process.env[`${envPrefix}ANTHROPIC_MODEL`] || 'claude-3-5-haiku-20241022',
      },
      gemini: {
        apiKey: options.gemini?.apiKey || process.env[`${envPrefix}GEMINI_KEY`],
        model: options.gemini?.model || process.env[`${envPrefix}GEMINI_MODEL`] || 'gemini-2.0-flash-exp',
      },
      groq: {
        apiKey: options.groq?.apiKey || process.env[`${envPrefix}GROQ_KEY`],
        model: options.groq?.model || process.env[`${envPrefix}GROQ_MODEL`] || 'llama-3.3-70b-versatile',
        baseUrl: options.groq?.baseUrl || process.env[`${envPrefix}GROQ_BASE_URL`] || 'https://api.groq.com/openai/v1',
      },
      ollama: {
        model: options.ollama?.model || process.env[`${envPrefix}OLLAMA_MODEL`] || 'llama3.2',
        baseUrl: options.ollama?.baseUrl || process.env[`${envPrefix}OLLAMA_BASE_URL`] || 'http://localhost:11434/v1',
      },
    }

    // Build core config from nuxt options
    const defaultLocaleName = options.locales.find((l) => l.code === options.defaultLocale)?.name || 'Spanish'

    function buildConfig(): AutoTranslateConfig {
      return {
        provider: options.provider,
        sourceLocale: options.defaultLocale!,
        sourceLocaleName: defaultLocaleName,
        targetLocales: options.locales,
        projectRoot: nuxt.options.srcDir,
        outputPath: options.outputPath || presets.nuxt.outputPath!,
        outputFormat: 'json',
        scanPaths: options.targetFolders || presets.nuxt.scanPaths!,
        scanExtensions: options.fileExtensions || presets.nuxt.scanExtensions!,
        scanPatterns: presets.nuxt.scanPatterns!,
        rootFiles: options.rootFiles,
        cacheEnabled: options.enableCache ?? true,
        cleanOrphaned: options.cleanOrphaned ?? false,
        backupEnabled: options.backupBeforeClean ?? true,
        backupPath: options.backupPath,
        maxBackups: options.maxBackups ?? 3,
        providerConfig: providerConfigs[options.provider],
      }
    }

    // Hook: Before build
    nuxt.hook('build:before', async () => {
      if (isRunning) return
      isRunning = true
      try {
        await translate(buildConfig(), envPrefix)
      } finally {
        isRunning = false
      }
    })

    // Hook: Watch for file changes in development
    nuxt.hook('builder:watch', async (_event, path) => {
      if (isRunning) return
      const ignorePaths = options.ignorePaths || [options.outputPath || 'i18n/locales']
      if (ignorePaths.some((ignorePath) => path.includes(ignorePath!))) return
      if (!options.fileExtensions?.some((ext) => path.endsWith(ext))) return

      isRunning = true
      try {
        await translate(buildConfig(), envPrefix)
      } finally {
        isRunning = false
      }
    })
  },
})

export default module
