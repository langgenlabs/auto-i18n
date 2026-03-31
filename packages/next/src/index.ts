import type { AutoTranslateConfig, LocaleConfig, ProviderConfig, ProviderName } from '@langgenlabs/auto-i18n'
import { presets, translate } from '@langgenlabs/auto-i18n'

export interface NextAutoTranslateOptions {
  /** Enable/disable auto-translate */
  enabled?: boolean
  /** LLM provider */
  provider?: ProviderName
  /** Source locale code */
  sourceLocale?: string
  /** Target locales */
  targetLocales?: LocaleConfig[]
  /** Output path for translation files (default: 'messages') */
  outputPath?: string
  /** Folders to scan */
  scanPaths?: string[]
  /** Provider configuration */
  providerConfig?: ProviderConfig
  /** Cache enabled */
  cacheEnabled?: boolean
  /** Clean orphaned keys */
  cleanOrphaned?: boolean
}

let hasRun = false

/**
 * Next.js plugin that auto-translates i18n keys during build.
 *
 * Usage in next.config.ts:
 * ```ts
 * import { withAutoTranslate } from '@langgenlabs/auto-i18n-next'
 *
 * export default withAutoTranslate({
 *   // ...your next config
 * }, {
 *   enabled: true,
 *   provider: 'openai',
 *   sourceLocale: 'es',
 *   targetLocales: [{ code: 'en', name: 'English' }],
 * })
 * ```
 */
export function withAutoTranslate(
  nextConfig: Record<string, any>,
  options: NextAutoTranslateOptions = {},
): Record<string, any> {
  if (!options.enabled) return nextConfig

  const preset = presets.next!
  const provider = options.provider || 'openai'
  const sourceLocale = options.sourceLocale || 'en'
  const targetLocales = options.targetLocales || []
  const sourceLocaleName = targetLocales.find((l) => l.code === sourceLocale)?.name || sourceLocale

  const config: AutoTranslateConfig = {
    provider,
    sourceLocale,
    sourceLocaleName,
    targetLocales: targetLocales.filter((l) => l.code !== sourceLocale),
    projectRoot: process.cwd(),
    outputPath: options.outputPath || preset.outputPath || 'messages',
    outputFormat: 'json',
    scanPaths: options.scanPaths || preset.scanPaths!,
    scanExtensions: preset.scanExtensions!,
    scanPatterns: preset.scanPatterns!,
    cacheEnabled: options.cacheEnabled ?? true,
    cleanOrphaned: options.cleanOrphaned ?? false,
    backupEnabled: true,
    maxBackups: 3,
    providerConfig: options.providerConfig || {},
  }

  return {
    ...nextConfig,
    webpack(webpackConfig: any, context: any) {
      // Run once during server compilation
      if (context.isServer && !hasRun) {
        hasRun = true
        translate(config).catch((err) => {
          console.error('[auto-i18n-next] Translation failed:', err)
        })
      }

      return typeof nextConfig.webpack === 'function' ? nextConfig.webpack(webpackConfig, context) : webpackConfig
    },
  }
}

// Re-export core types
export type {
  AutoTranslateConfig,
  LocaleConfig,
  ProviderConfig,
  ProviderName,
} from '@langgenlabs/auto-i18n'
