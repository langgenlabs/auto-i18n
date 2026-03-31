import { getProvider, initializeProviders } from './providers'
import { TranslationFileService } from './services/file.service'
import { ScannerService } from './services/scanner.service'
import { TranslatorService } from './services/translator.service'
import type { AutoTranslateConfig, ProviderConfig } from './types'
import { Logger } from './utils/logger'

const logger = new Logger('auto-translate')

/**
 * Resolves provider configuration from config and environment variables.
 * Supports a configurable env prefix (default: AUTO_TRANSLATE_).
 */
function resolveProviderConfig(
  provider: string,
  config: AutoTranslateConfig,
  envPrefix: string = 'AUTO_TRANSLATE_',
): ProviderConfig {
  const explicit = config.providerConfig || {}
  const upperProvider = provider.toUpperCase()

  return {
    apiKey: explicit.apiKey || process.env[`${envPrefix}${upperProvider}_KEY`],
    model: explicit.model || process.env[`${envPrefix}${upperProvider}_MODEL`],
    baseUrl: explicit.baseUrl || process.env[`${envPrefix}${upperProvider}_BASE_URL`],
  }
}

/**
 * Main translation function — framework-agnostic.
 * Scans source code for translation keys and translates new ones via LLM.
 */
export async function translate(config: AutoTranslateConfig, envPrefix?: string): Promise<void> {
  try {
    const provider = config.provider
    const providerConfig = resolveProviderConfig(provider, config, envPrefix)

    // Initialize the active provider
    await initializeProviders({ [provider]: providerConfig }, provider)

    const translationProvider = getProvider(provider)
    const fileService = new TranslationFileService(
      config.projectRoot,
      config.outputPath,
      config.backupPath,
      config.backupEnabled,
      config.maxBackups,
    )

    // Collect all function names from scan patterns
    const functionNames = config.scanPatterns.flatMap((p) => p.functions)
    const scanner = new ScannerService(
      config.projectRoot,
      config.scanPaths,
      config.scanExtensions,
      functionNames,
      config.rootFiles,
    )
    const translator = new TranslatorService(translationProvider)

    // Load existing translations for source locale
    const existingTranslations = fileService.load(config.sourceLocale)
    const existingKeys = new Set(Object.keys(existingTranslations))

    // Scan source code
    const scanResult = scanner.scan(config.cacheEnabled ? existingKeys : new Set())

    logger.info(`Found ${scanResult.newKeys.size} new keys`)
    logger.info(`Found ${scanResult.orphanedKeys.size} orphaned keys`)

    if (scanResult.newKeys.size === 0 && scanResult.orphanedKeys.size === 0) {
      logger.info('No changes needed - all translations are up to date')
      return
    }

    if (scanResult.newKeys.size === 0 && !config.cleanOrphaned) {
      logger.info('No new keys to translate and orphaned cleaning is disabled')
      return
    }

    // Update source locale file (key = value for source language)
    if (scanResult.newKeys.size > 0 || (config.cleanOrphaned && scanResult.orphanedKeys.size > 0)) {
      const translations = Object.fromEntries(Array.from(scanResult.newKeys).map((k) => [k, k]))
      const existing = fileService.load(config.sourceLocale)
      let merged = { ...existing, ...translations }

      if (config.cleanOrphaned && scanResult.orphanedKeys.size > 0) {
        const beforeCount = Object.keys(merged).length
        merged = Object.fromEntries(Object.entries(merged).filter(([k]) => scanResult.allKeys.has(k)))
        const removedCount = beforeCount - Object.keys(merged).length
        if (removedCount > 0) {
          logger.info(`Cleaned ${removedCount} orphaned keys from ${config.sourceLocale}`)
        }
      }

      fileService.save(config.sourceLocale, merged)
      logger.success(`Saved ${scanResult.newKeys.size} new keys for ${config.sourceLocale} (source)`)
    }

    // Translate for each target locale
    for (const locale of config.targetLocales) {
      if (locale.code === config.sourceLocale) continue

      logger.info(`Processing ${locale.name} (${locale.code})`)

      const result = await translator.translateKeys(scanResult.newKeys, config.sourceLocaleName, locale.name)

      const existing = fileService.load(locale.code)
      let merged = { ...existing, ...result.successful }

      if (config.cleanOrphaned && scanResult.orphanedKeys.size > 0) {
        const beforeCount = Object.keys(merged).length
        merged = Object.fromEntries(Object.entries(merged).filter(([k]) => scanResult.allKeys.has(k)))
        const removedCount = beforeCount - Object.keys(merged).length
        if (removedCount > 0) {
          logger.info(`Cleaned ${removedCount} orphaned keys from ${locale.code}`)
        }
      }

      fileService.save(locale.code, merged)

      if (result.failed.length > 0) {
        const existingErrors = fileService.loadErrors()
        fileService.saveErrors([...existingErrors, ...result.failed])
        logger.warn(`${result.failed.length} translations failed for ${locale.code}`)
      }

      logger.success(`Saved ${Object.keys(result.successful).length} new translations for ${locale.code}`)
    }
  } catch (error) {
    logger.error('Translation process failed:', error)
    throw error
  }
}
