import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      perfectionist,
    },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'react-refresh/only-export-components': [
        'error',
        {
          allowConstantExport: true,
          allowExportNames: ['buttonVariants'],
        },
      ],

      '@typescript-eslint/consistent-type-imports': [
        'warn',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
        },
      ],

      'perfectionist/sort-imports': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
          newlinesBetween: 1,
          newlinesInside: 0,
          sortSideEffects: false,

          customGroups: [
            {
              groupName: 'react',
              elementNamePattern: '^react$',
            },
            {
              groupName: 'shared',
              elementNamePattern: '^@/(?!features/)',
            },
            {
              groupName: 'cross-feature-types',
              selector: 'type',
              elementNamePattern: '^@/features/',
            },
            {
              groupName: 'cross-feature',
              elementNamePattern: '^@/features/',
            },
            {
              groupName: 'local-types',
              selector: 'type',
              elementNamePattern: '^\\.',
            },
            {
              groupName: 'local-components',
              elementNamePattern: '(^\\./[^/]+$|/components/)',
            },
            {
              groupName: 'local',
              elementNamePattern: '^\\.',
            },
          ],

          groups: [
            'react',
            { newlinesBetween: 0 },
            ['builtin', 'external', 'type-builtin', 'type-external'],
            'shared',
            'cross-feature',
            'cross-feature-types',
            'local',
            'local-types',
            'local-components',
            'unknown',
          ],
        },
      ],

      'perfectionist/sort-named-imports': [
        'warn',
        {
          type: 'alphabetical',
          order: 'asc',
        },
      ],
    },
  },
])
