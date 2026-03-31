# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Development Commands

```bash
# Install dependencies
pnpm install

# Build all packages (turbo orchestrated, respects dependency graph)
pnpm build

# Build a single package
pnpm --filter @langgenlabs/auto-i18n build
pnpm --filter @langgenlabs/auto-i18n-cli build
pnpm --filter @langgenlabs/auto-i18n-next build
pnpm --filter @langgenlabs/auto-i18n-nuxt build

# Dev mode (watch, all packages)
pnpm dev

# Run tests (vitest in core, no tests written yet)
pnpm test

# Clean build artifacts
pnpm clean
```

## Architecture

This is a **pnpm monorepo** using **Turbo** for build orchestration. It implements an LLM-powered i18n translation system that scans source code for translation keys and auto-translates them via LLM providers.

### Package Dependency Graph

```
@langgenlabs/auto-i18n-cli  ──→ @langgenlabs/auto-i18n
@langgenlabs/auto-i18n-next ──→ @langgenlabs/auto-i18n
@langgenlabs/auto-i18n-nuxt ──→ @langgenlabs/auto-i18n + @nuxt/kit
```

### Packages

- **`packages/core`** — Framework-agnostic translation engine (`@langgenlabs/auto-i18n`). Contains providers (OpenAI, Anthropic, Gemini, Groq, Ollama), services (scanner, translator, file I/O), presets for 8 frameworks, and all shared types. This is the only package with runtime logic.
- **`packages/cli`** — CLI binary (`auto-i18n`) with commands: `init`, `scan`, `translate`/`sync`, `check`, `clean`. Loads config from `auto-i18n.config.ts`.
- **`packages/next`** — Next.js integration (`@langgenlabs/auto-i18n-next`). Exports `withAutoTranslate()` HOF that wraps next config and runs translation during server webpack build.
- **`packages/nuxt`** — Nuxt 3 module (`@langgenlabs/auto-i18n-nuxt`). Hooks into `build:before` and `builder:watch`. Auto-detects `@nuxtjs/i18n` config.

### Core Internals

The main flow is: **scan source → diff against existing translations → batch translate new keys → write files**.

- **Providers** (`core/src/providers/`) all implement `TranslationProvider` interface with `translate()` and optional `translateBatch()`. Batching kicks in at 20+ keys (30 keys per chunk). Only the active provider is instantiated (lazy loading).
- **ScannerService** uses regex patterns (not AST) built from configured function names (e.g., `$t`, `t`) to extract translation keys from source files.
- **TranslatorService** orchestrates LLM calls with concurrency limit of 5. Includes validation that variables (`{name}`) and HTML tags are preserved in translations.
- **TranslationFileService** handles loading/saving translation files with a timestamped backup system (max 3 backups per locale).
- **Presets** (`core/src/presets.ts`) provide sensible defaults for nuxt, next, react, angular, laravel, django, express, and rails.
- **`translate()`** (`core/src/translate.ts`) is the main orchestration function called by all integrations.

### Type Patterns

- `Result<T, E>` type used for success/failure returns: `{ success: true; data: T } | { success: false; error: E }`
- Provider config resolved from explicit config + env vars (prefix: `AUTO_I18N_` for CLI, `NUXT_AUTO_I18N_` for Nuxt)
- LLM provider SDKs (`openai`, `@anthropic-ai/sdk`, `@google/generative-ai`) are **optional peer dependencies**

### TypeScript

All packages extend `tsconfig.base.json` (ES2022, ESNext modules, strict mode). Output goes to `dist/` in each package.
