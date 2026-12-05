import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { normalizeConfig } from '../src/config.js'
import { resolveScopes } from '../src/scope.js'
import { buildDigest } from '../src/digest.js'

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-digest-'))
  mkdirSync(join(root, 'common', 'memories'), { recursive: true })
  mkdirSync(join(root, 'work', 'memories'), { recursive: true })
  mkdirSync(join(root, 'work', 'projects', 'app'), { recursive: true })
  writeFileSync(join(root, 'PROFILE.md'), '# 画像\n\n- 用中文回答\n- 只交付要求内的改动\n', 'utf8')
  writeFileSync(
    join(root, 'common', 'MEMORY.md'),
    '# 索引\n\n- [a](memories/a.md) — 通用事实 A\n- [b](memories/b.md) — 通用事实 B\n',
    'utf8',
  )
  writeFileSync(join(root, 'work', 'MEMORY.md'), '# 索引\n\n- [c](memories/c.md) — 工作事实 C\n', 'utf8')
  writeFileSync(
    join(root, 'work', 'projects', 'app', 'MEMORY.md'),
    '# 索引\n\n- [d](d.md) — 项目事实 D\n',
    'utf8',
  )
  const config = normalizeConfig({
    root,
    profile: 'PROFILE.md',
    scopes: [
      { id: 'common', dir: 'common', always: true },
      { id: 'work', dir: 'work', paths: [join(root, 'code')] },
    ],
  })
  return { root, config }
}

test('摘要包含画像、当前范围和项目索引', () => {
  const { root, config } = setup()
  const cwd = join(root, 'code', 'app')
  const resolved = resolveScopes(config, cwd)
  const text = buildDigest({ config, cwd, resolved })
  assert.match(text, /## Memory/)
  assert.match(text, /Profile/)
  assert.match(text, /用中文回答/)
  assert.match(text, /Project index: app/)
  assert.match(text, /项目事实 D/)
  assert.match(text, /Index: common/)
  assert.match(text, /Index: work/)
})

test('预算会硬截断，不超预算', () => {
  const { root, config } = setup()
  const cwd = join(root, 'code', 'app')
  const resolved = resolveScopes(config, cwd)
  const small = { ...config, budgetChars: 500 }
  const text = buildDigest({ config: small, cwd, resolved })
  assert.ok(text.length <= 500, `length ${text.length}`)
})

test('没有可见范围时不注入', () => {
  const { root, config } = setup()
  const only = { ...config, scopes: [{ ...config.scopes[1], always: false }] }
  const resolved = resolveScopes(only, join(root, 'elsewhere'))
  assert.equal(buildDigest({ config: only, cwd: join(root, 'elsewhere'), resolved }), '')
})
