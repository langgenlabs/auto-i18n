import type { AutoTranslateConfig } from './types'

type Preset = Partial<AutoTranslateConfig>

export const presets: Record<string, Preset> = {
  nuxt: {
    scanPaths: ['components', 'pages', 'composables', 'layouts', 'middleware', 'plugins', 'store', 'utils'],
    scanExtensions: ['.vue', '.ts', '.js'],
    scanPatterns: [
      {
        name: 'vue-i18n',
        functions: ['$t', 't'],
        extensions: ['.vue', '.ts', '.js'],
        parser: 'vue-sfc',
      },
    ],
    outputFormat: 'json',
    outputPath: 'i18n/locales',
  },

  next: {
    scanPaths: ['app', 'components', 'lib', 'src'],
    scanExtensions: ['.tsx', '.ts', '.jsx', '.js'],
    scanPatterns: [
      {
        name: 'next-intl',
        functions: ['t'],
        extensions: ['.tsx', '.ts', '.jsx', '.js'],
        parser: 'babel',
      },
    ],
    outputFormat: 'json',
    outputPath: 'messages',
  },

  react: {
    scanPaths: ['src'],
    scanExtensions: ['.tsx', '.ts', '.jsx', '.js'],
    scanPatterns: [
      {
        name: 'react-i18next',
        functions: ['t'],
        extensions: ['.tsx', '.ts', '.jsx', '.js'],
        parser: 'babel',
      },
    ],
    outputFormat: 'json',
    outputPath: 'public/locales',
  },

  angular: {
    scanPaths: ['src'],
    scanExtensions: ['.ts', '.html'],
    scanPatterns: [
      {
        name: 'angular-localize-ts',
        functions: ['$localize'],
        extensions: ['.ts'],
        parser: 'babel',
      },
      {
        name: 'angular-i18n-html',
        functions: [],
        extensions: ['.html'],
        parser: 'angular',
      },
    ],
    outputFormat: 'xliff',
    outputPath: 'src/locale',
  },

  laravel: {
    scanPaths: ['resources/views', 'app', 'routes'],
    scanExtensions: ['.php', '.blade.php'],
    scanPatterns: [
      {
        name: 'laravel',
        functions: ['__', 'trans', '@lang'],
        extensions: ['.php', '.blade.php'],
        parser: 'regex',
      },
    ],
    outputFormat: 'json',
    outputPath: 'lang',
  },

  django: {
    scanPaths: ['.'],
    scanExtensions: ['.py', '.html'],
    scanPatterns: [
      {
        name: 'django-gettext',
        functions: ['_', 'gettext', 'ngettext', 'gettext_lazy'],
        extensions: ['.py', '.html'],
        parser: 'regex',
      },
    ],
    outputFormat: 'po',
    outputPath: 'locale',
  },

  express: {
    scanPaths: ['src', 'routes', 'controllers', 'views'],
    scanExtensions: ['.ts', '.js'],
    scanPatterns: [
      {
        name: 'i18next',
        functions: ['t', 'req.t', 'i18next.t'],
        extensions: ['.ts', '.js'],
        parser: 'babel',
      },
    ],
    outputFormat: 'json',
    outputPath: 'locales',
  },

  rails: {
    scanPaths: ['app'],
    scanExtensions: ['.rb', '.erb', '.haml'],
    scanPatterns: [
      {
        name: 'rails-i18n',
        functions: ['t', 'I18n.t', 'translate'],
        extensions: ['.rb', '.erb'],
        parser: 'regex',
      },
    ],
    outputFormat: 'yaml',
    outputPath: 'config/locales',
  },
}
