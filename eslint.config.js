import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'references']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // One digit style: Arabic words with Latin digits (0-9) everywhere.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.object.name='Intl'] > Literal[value=/^ar/]",
          message:
            'Use APP_DISPLAY_LOCALE from src/shared/utils/locale.ts (Arabic words, Latin digits).',
        },
        {
          selector:
            'CallExpression[callee.property.name=/^toLocale(String|DateString|TimeString)$/] > Literal[value=/^ar/]',
          message:
            'Use APP_DISPLAY_LOCALE from src/shared/utils/locale.ts (Arabic words, Latin digits).',
        },
        {
          selector: 'Literal[value=/[٠-٩]/]',
          message: 'Use Latin digits (0-9). Sloty does not use Arabic-Indic digits.',
        },
        {
          selector: 'TemplateElement[value.raw=/[٠-٩]/]',
          message: 'Use Latin digits (0-9). Sloty does not use Arabic-Indic digits.',
        },
        {
          selector: 'JSXText[value=/[٠-٩]/]',
          message: 'Use Latin digits (0-9). Sloty does not use Arabic-Indic digits.',
        },
      ],
    },
  },
  {
    files: ['tests/**/*.ts'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
])
