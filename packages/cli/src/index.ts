#!/usr/bin/env node

import type { AutoTranslateConfig } from '@langgenlabs/auto-i18n'
import { translate } from '@langgenlabs/auto-i18n'
import { existsSync } from 'fs'
import { resolve } from 'path'
import { loadConfig } from './config'

const commands = ['scan', 'translate', 'sync', 'check', 'clean', 'init'] as const
type Command = (typeof commands)[number]

async function main() {
  const args = process.argv.slice(2)
  const command = (args[0] || 'sync') as Command

  if (args.includes('--help') || args.includes('-h')) {
    printHelp()
    return
  }

  if (command === 'init') {
    await initConfig()
    return
  }

  if (!commands.includes(command)) {
    console.error(`Unknown command: ${command}`)
    console.error(`Available commands: ${commands.join(', ')}`)
    process.exit(1)
  }

  const config = await loadConfig()

  if (!config) {
    console.error('No auto-i18n.config.ts found. Run `auto-i18n init` to create one.')
    process.exit(1)
  }

  switch (command) {
    case 'scan':
      await runScan(config)
      break
    case 'translate':
    case 'sync':
      await runTranslate(config)
      break
    case 'check':
      await runCheck(config)
      break
    case 'clean':
      await runClean(config)
      break
  }
}

async function runScan(config: AutoTranslateConfig) {
  const { ScannerService, TranslationFileService } = await import('@langgenlabs/auto-i18n')

  const fileService = new TranslationFileService(config.projectRoot, config.outputPath, undefined, false, 0)
  const functionNames = config.scanPatterns.flatMap((p) => p.functions)
  const scanner = new ScannerService(
    config.projectRoot,
    config.scanPaths,
    config.scanExtensions,
    functionNames,
    config.rootFiles,
  )

  const existing = fileService.load(config.sourceLocale)
  const result = scanner.scan(new Set(Object.keys(existing)))

  console.log(`\n  Found ${result.allKeys.size} total keys across source files`)
  console.log(`  ${result.newKeys.size} new keys (not yet translated)`)
  console.log(`  ${result.orphanedKeys.size} orphaned keys (no longer in code)\n`)
}

async function runTranslate(config: AutoTranslateConfig) {
  await translate(config)
}

async function runCheck(config: AutoTranslateConfig) {
  const { ScannerService, TranslationFileService } = await import('@langgenlabs/auto-i18n')

  const fileService = new TranslationFileService(config.projectRoot, config.outputPath, undefined, false, 0)
  const functionNames = config.scanPatterns.flatMap((p) => p.functions)
  const scanner = new ScannerService(
    config.projectRoot,
    config.scanPaths,
    config.scanExtensions,
    functionNames,
    config.rootFiles,
  )

  const existing = fileService.load(config.sourceLocale)
  const result = scanner.scan(new Set(Object.keys(existing)))

  let hasErrors = false

  if (result.newKeys.size > 0) {
    console.error(`\n  ${result.newKeys.size} keys missing translations:`)
    for (const key of Array.from(result.newKeys).slice(0, 10)) {
      console.error(`    - "${key.substring(0, 60)}${key.length > 60 ? '...' : ''}"`)
    }
    if (result.newKeys.size > 10) {
      console.error(`    ... and ${result.newKeys.size - 10} more`)
    }
    hasErrors = true
  }

  for (const locale of config.targetLocales) {
    if (locale.code === config.sourceLocale) continue
    const translations = fileService.load(locale.code)
    const missingCount = result.allKeys.size - Object.keys(translations).length
    if (missingCount > 0) {
      console.error(`  ${locale.code}: ${missingCount} keys missing`)
      hasErrors = true
    }
  }

  if (hasErrors) {
    console.error('\n  Run `auto-i18n sync` to fix.\n')
    process.exit(1)
  }

  console.log('\n  All translations are up to date.\n')
}

async function runClean(config: AutoTranslateConfig) {
  await translate({ ...config, cleanOrphaned: true })
}

async function initConfig() {
  const configPath = resolve(process.cwd(), 'auto-i18n.config.ts')

  if (existsSync(configPath)) {
    console.error('auto-i18n.config.ts already exists.')
    process.exit(1)
  }

  const { writeFileSync } = await import('fs')

  const template = `import { defineConfig } from '@langgenlabs/auto-i18n-cli'

export default defineConfig({
  preset: 'react', // nuxt, next, react, angular, laravel, django, express, rails

  provider: 'openai',
  sourceLocale: 'es',
  targetLocales: [
    { code: 'en', name: 'English' },
  ],

  // Override output path if needed (preset provides a default)
  // outputPath: 'locales',
})
`

  writeFileSync(configPath, template, 'utf-8')
  console.log('\n  Created auto-i18n.config.ts')
  console.log('  Set your API key: export AUTO_I18N_OPENAI_KEY=sk-...\n')
}

function printHelp() {
  console.log(`
  auto-i18n - Automatic i18n translations using LLMs

  Commands:
    scan        Scan source code and show key summary
    translate   Translate new keys to all target locales
    sync        Scan + translate in one step (default)
    check       Verify no keys are missing (for CI)
    clean       Remove orphaned translations
    init        Create auto-i18n.config.ts

  Usage:
    npx auto-i18n sync
    npx auto-i18n check
    npx auto-i18n init

  Environment:
    AUTO_I18N_OPENAI_KEY       OpenAI API key
    AUTO_I18N_ANTHROPIC_KEY    Anthropic API key
    AUTO_I18N_GEMINI_KEY       Google Gemini API key
    AUTO_I18N_GROQ_KEY         Groq API key
`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
