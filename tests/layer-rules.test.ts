// Proves the ESLint layer rules (ARCHITECTURE §4) catch wrong-layer imports.
// Each case lints a snippet as if it lived at `filePath`; the file does not need to exist.
import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint()

async function ruleIds(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath })
  return (result?.messages ?? []).map((m) => m.ruleId ?? 'fatal')
}

describe('layer rules: allowed imports pass', () => {
  it('domain may import other domain files', async () => {
    expect(await ruleIds("export { x } from './units'\n", 'src/domain/probe.ts')).toEqual([])
  })

  it('a route may import schemas', async () => {
    expect(await ruleIds("export { x } from '../schemas/audit'\n", 'src/routes/probe.tsx')).toEqual([])
  })

  it('schemas may import zod and domain', async () => {
    const code = "import { z } from 'zod'\nimport { g } from '../domain/units'\nexport const s = [z, g]\n"
    expect(await ruleIds(code, 'src/schemas/probe.ts')).toEqual([])
  })
})

describe('layer rules: wrong-layer imports fail', () => {
  const cases: Array<[string, string, string, string]> = [
    ['domain → zod', "import { z } from 'zod'\nexport const s = z\n", 'src/domain/probe.ts', 'no-restricted-imports'],
    ['domain → react', "import { useState } from 'react'\nexport const s = useState\n", 'src/domain/probe.ts', 'no-restricted-imports'],
    ['domain → db', "import { db } from '../db/client'\nexport const s = db\n", 'src/domain/probe.ts', 'no-restricted-imports'],
    ['domain → drizzle', "import { sql } from 'drizzle-orm'\nexport const s = sql\n", 'src/domain/probe.ts', 'no-restricted-imports'],
    ['domain reads the clock', 'export const t = Date.now()\n', 'src/domain/probe.ts', 'no-restricted-properties'],
    ['domain creates "now"', 'export const t = new Date()\n', 'src/domain/probe.ts', 'no-restricted-syntax'],
    ['domain reads env', 'export const e = process.env.X\n', 'src/domain/probe.ts', 'no-restricted-globals'],
    ['schemas → db', "import { db } from '../db/client'\nexport const s = db\n", 'src/schemas/probe.ts', 'no-restricted-imports'],
    ['db → routes', "import { Route } from '../routes/index'\nexport const s = Route\n", 'src/db/probe.ts', 'no-restricted-imports'],
    ['server → react', "import { useState } from 'react'\nexport const s = useState\n", 'src/server/probe.ts', 'no-restricted-imports'],
    ['route → db', "import { db } from '../db/client'\nexport const s = db\n", 'src/routes/probe.tsx', 'no-restricted-imports'],
    ['component → drizzle', "import { sql } from 'drizzle-orm'\nexport const s = sql\n", 'src/components/probe.tsx', 'no-restricted-imports'],
  ]

  it.each(cases)('%s', async (_name, code, filePath, expectedRule) => {
    expect(await ruleIds(code, filePath)).toContain(expectedRule)
  })

  it('domain rejects `any`', async () => {
    expect(await ruleIds('export const a: any = 1\n', 'src/domain/probe.ts')).toContain(
      '@typescript-eslint/no-explicit-any',
    )
  })
})
