// ESLint flat config. Layer rules mirror ARCHITECTURE.md §4; tests/layer-rules.test.ts proves them.
import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/** Build a no-restricted-imports rule from regex patterns. */
const banImports = (rules) => [
  'error',
  { patterns: rules.map(([regex, message]) => ({ regex, message })) },
]

const FRAMEWORKS = '^(react|react-dom|@tanstack)(/|$)'
const DB_LIBS = '^(drizzle-orm|@neondatabase)(/|$)'

export default tseslint.config(
  {
    ignores: [
      'node_modules/',
      'dist/',
      '.output/',
      '.tanstack/',
      '.nitro/',
      '.vercel/',
      'coverage/',
      'mockups/',
      'src/routeTree.gen.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },

  // domain: PURE. Imports nothing outside itself; no env, no clock.
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': banImports([
        [FRAMEWORKS, 'src/domain is pure: no React or TanStack (ARCHITECTURE §4).'],
        [DB_LIBS, 'src/domain is pure: no database code (ARCHITECTURE §4).'],
        ['^zod(/|$)', 'src/domain is pure: Zod lives in src/schemas (ARCHITECTURE §4, ADR-015).'],
        ['^node:', 'src/domain is pure: no Node built-ins (ARCHITECTURE §4).'],
        [
          '(^|/)(schemas|db|server|routes|components)(/|$)',
          'src/domain imports nothing outside itself (ARCHITECTURE §4).',
        ],
      ]),
      'no-restricted-globals': [
        'error',
        { name: 'process', message: 'src/domain may not read process.env (ARCHITECTURE §4).' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'src/domain may not read the clock; pass dates in (ARCHITECTURE §4).' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'src/domain may not read the clock; pass dates in (ARCHITECTURE §4).',
        },
      ],
    },
  },

  // schemas: zod + domain only.
  {
    files: ['src/schemas/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': banImports([
        [FRAMEWORKS, 'src/schemas may import zod and src/domain only (ARCHITECTURE §4).'],
        [DB_LIBS, 'src/schemas may import zod and src/domain only (ARCHITECTURE §4).'],
        ['(^|/)(db|server|routes|components)(/|$)', 'src/schemas may import zod and src/domain only (ARCHITECTURE §4).'],
      ]),
    },
  },

  // db: drizzle + driver; never UI or server logic.
  {
    files: ['src/db/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': banImports([
        [FRAMEWORKS, 'src/db may not import React or TanStack (ARCHITECTURE §4).'],
        ['(^|/)(server|routes|components)(/|$)', 'src/db may not import server, routes or components (ARCHITECTURE §4).'],
      ]),
    },
  },

  // server (auth, access, services): never UI.
  {
    files: ['src/server/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': banImports([
        ['^(react|react-dom)(/|$)', 'src/server may not import React (ARCHITECTURE §4).'],
        ['(^|/)(routes|components)(/|$)', 'src/server may not import routes or components (ARCHITECTURE §4).'],
      ]),
    },
  },

  // routes and components: never the database directly.
  {
    files: ['src/routes/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': banImports([
        [DB_LIBS, 'UI never touches the database; call a service via a server function (ARCHITECTURE §4).'],
        ['(^|/)db(/|$)', 'UI never touches the database; call a service via a server function (ARCHITECTURE §4).'],
      ]),
    },
  },
)
