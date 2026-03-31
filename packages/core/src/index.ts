// Main function

// Presets
export { presets } from './presets'
export type { TranslationProvider } from './providers'

// Providers
export { getProvider, initializeProviders, registerProvider } from './providers'
export { TranslationFileService } from './services/file.service'

// Services
export { ScannerService } from './services/scanner.service'
export { TranslatorService } from './services/translator.service'
export { translate } from './translate'
// Types
export type {
  AutoTranslateConfig,
  FileHandler,
  LocaleConfig,
  OutputFormat,
  ParserType,
  ProviderConfig,
  ProviderName,
  Result,
  ScanResult,
  TranslationBatchResult,
  TranslationError,
  TranslationPattern,
  TranslationResult,
} from './types'
// Utils
export { Logger } from './utils/logger'
export { TranslationValidator } from './utils/validators'
