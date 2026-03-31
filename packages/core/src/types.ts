// ============================================
// Core Configuration
// ============================================

export interface AutoTranslateConfig {
  /** LLM provider to use */
  provider: ProviderName

  /** Source locale code (the language you write code in) */
  sourceLocale: string

  /** Source locale human-readable name (e.g., 'Español') */
  sourceLocaleName: string

  /** Target locales to translate to */
  targetLocales: LocaleConfig[]

  /** Project root directory */
  projectRoot: string

  /** Output path for translation files (relative to projectRoot) */
  outputPath: string

  /** Translation file format */
  outputFormat: OutputFormat

  /** Folders to scan for translation keys (relative to projectRoot) */
  scanPaths: string[]

  /** File extensions to scan */
  scanExtensions: string[]

  /** Translation function patterns to detect */
  scanPatterns: TranslationPattern[]

  /** Root-level files to scan individually */
  rootFiles?: string[]

  /** Only translate new keys (cache existing) */
  cacheEnabled: boolean

  /** Remove orphaned translations */
  cleanOrphaned: boolean

  /** Create backups before modifying files */
  backupEnabled: boolean

  /** Backup directory (relative to projectRoot) */
  backupPath?: string

  /** Maximum backups to keep per locale */
  maxBackups: number

  /** Provider-specific configuration */
  providerConfig: ProviderConfig
}

// ============================================
// Scan Patterns
// ============================================

export type ParserType = 'vue-sfc' | 'babel' | 'angular' | 'php' | 'python' | 'regex'

export interface TranslationPattern {
  /** Pattern name for logging */
  name: string

  /** Function names to detect: ['$t', 't'] or ['__', 'trans'] or ['_', 'gettext'] */
  functions: string[]

  /** File extensions where this pattern applies */
  extensions: string[]

  /** Parser type to use */
  parser: ParserType
}

// ============================================
// Output Formats
// ============================================

export type OutputFormat = 'json' | 'json-nested' | 'po' | 'xliff' | 'yaml' | 'php'

export interface FileHandler {
  /** Read translations from a file */
  load(filePath: string): Record<string, string>

  /** Write translations to a file */
  save(filePath: string, translations: Record<string, string>): void

  /** File extension (e.g., '.json', '.po') */
  extension: string
}

// ============================================
// Locale Configuration
// ============================================

export interface LocaleConfig {
  /** Locale code (e.g., 'en', 'es', 'fr') */
  code: string

  /** Human-readable name (e.g., 'English', 'Español') */
  name: string

  /** Optional output filename (defaults to `${code}.json`) */
  file?: string
}

// ============================================
// Provider Configuration
// ============================================

export type ProviderName = 'openai' | 'anthropic' | 'gemini' | 'groq' | 'ollama'

export interface ProviderConfig {
  /** API key for the provider */
  apiKey?: string

  /** Model to use for translation */
  model?: string

  /** Base URL for the API (useful for proxies or local models) */
  baseUrl?: string
}

// ============================================
// Result Types
// ============================================

export type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E }

export type TranslationResult = Result<{ key: string; value: string }, { key: string; error: string }>

export interface TranslationError {
  key: string
  error: string
  timestamp?: string
}

export interface TranslationBatchResult {
  successful: Record<string, string>
  failed: TranslationError[]
}

// ============================================
// Scan Result
// ============================================

export interface ScanResult {
  /** New keys found that don't exist in current translations */
  newKeys: Set<string>
  /** All keys found in source code */
  allKeys: Set<string>
  /** Keys that exist in translations but not in source code */
  orphanedKeys: Set<string>
  /** Map of key to list of file locations where it's used */
  keyLocations: Map<string, string[]>
}
