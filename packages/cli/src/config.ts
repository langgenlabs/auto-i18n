import type { AutoTranslateConfig, ProviderName } from '@langgenlabs/auto-i18n'
import { presets } from '@langgenlabs/auto-i18n'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { pathToFileURL } from 'url'

interface UserConfig {
  preset?: string
  provider?: ProviderName
  sourceLocale?: string
  targetLocales?: { code: string; name: string; file?: string }[]
  outputPath?: string
  scanPaths?: string[]
  scanExtensions?: string[]
  rootFiles?: string[]
  cacheEnabled?: boolean
  cleanOrphaned?: boolean
  providerConfig?: { apiKey?: string; model?: string; baseUrl?: string }
}

/**
 * Helper for users to define config with type safety
 */
export function defineConfig(config: UserConfig): UserConfig {
  return config
}

/**
 * Load auto-i18n.config.ts from project root
 */
export async function loadConfig(): Promise<AutoTranslateConfig | null> {
  const projectRoot = process.cwd()

  // Try to find config file
  const configPaths = [
    resolve(projectRoot, 'auto-i18n.config.ts'),
    resolve(projectRoot, 'auto-i18n.config.js'),
    resolve(projectRoot, 'auto-i18n.config.mjs'),
  ]

  let configPath: string | null = null
  for (const p of configPaths) {
    if (existsSync(p)) {
      configPath = p
      break
    }
  }

  if (!configPath) return null

  // Dynamic import the config
  const configModule = await import(pathToFileURL(configPath).href)
  const userConfig: UserConfig = configModule.default || configModule

  // Resolve preset
  const presetName = userConfig.preset || 'react'
  const preset = presets[presetName] || {}

  // Resolve provider
  const provider = userConfig.provider || 'openai'

  // Resolve source locale name
  const sourceLocale = userConfig.sourceLocale || 'es'
  const allLocales = userConfig.targetLocales || []
  const sourceLocaleName = allLocales.find((l) => l.code === sourceLocale)?.name || sourceLocale

  // Build full config: user overrides > preset > defaults
  const config: AutoTranslateConfig = {
    provider,
    sourceLocale,
    sourceLocaleName,
    targetLocales: allLocales.filter((l) => l.code !== sourceLocale),
    projectRoot,
    outputPath: userConfig.outputPath || preset.outputPath || 'locales',
    outputFormat: preset.outputFormat || 'json',
    scanPaths: userConfig.scanPaths || preset.scanPaths || ['src'],
    scanExtensions: userConfig.scanExtensions || preset.scanExtensions || ['.ts', '.js'],
    scanPatterns: preset.scanPatterns || [
      { name: 'default', functions: ['t'], extensions: ['.ts', '.js'], parser: 'regex' },
    ],
    rootFiles: userConfig.rootFiles,
    cacheEnabled: userConfig.cacheEnabled ?? true,
    cleanOrphaned: userConfig.cleanOrphaned ?? false,
    backupEnabled: true,
    maxBackups: 3,
    providerConfig: userConfig.providerConfig || {},
  }

  return config
}
