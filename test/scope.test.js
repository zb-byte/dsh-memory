import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { normalizeConfig } from '../src/config.js'
import { projectKeyFor, resolveScopes } from '../src/scope.js'

function tempRoot() {
  return mkdtempSync(join(tmpdir(), 'dsh-memory-scope-'))
}

test('默认配置是单目录、单 always scope', () => {
  const config = normalizeConfig({ root: tempRoot() })
  assert.equal(config.scopes.length, 1)
  assert.equal(config.scopes[0].id, 'memory')
  assert.equal(config.scopes[0].always, true)
  const resolved = resolveScopes(config, '/definitely/not/registered')
  assert.deepEqual(resolved.active.map((scope) => scope.id), ['memory'])
})

test('路径按最长前缀匹配，未命中只剩 always scope', () => {
  const root = tempRoot()
  const config = normalizeConfig({
    root,
    scopes: [
      { id: 'common', dir: 'common', always: true },
      { id: 'work', dir: 'work', paths: [join(root, 'code')] },
      { id: 'personal', dir: 'personal', paths: [join(root, 'code', 'private')] },
    ],
  })

  const insideWork = resolveScopes(config, join(root, 'code', 'app'))
  assert.deepEqual(insideWork.active.map((scope) => scope.id), ['common', 'work'])
  assert.equal(insideWork.primary.id, 'work')
  assert.equal(insideWork.project, 'app')

  const insidePersonal = resolveScopes(config, join(root, 'code', 'private', 'notes'))
  assert.deepEqual(insidePersonal.active.map((scope) => scope.id), ['common', 'personal'])
  assert.equal(insidePersonal.primary.id, 'personal')

  const outside = resolveScopes(config, join(root, 'elsewhere'))
  assert.deepEqual(outside.active.map((scope) => scope.id), ['common'])
  assert.equal(outside.primary.id, 'common')
  assert.equal(outside.project, undefined)
})

test('没有 always 且路径不命中时，什么都不激活（fail-closed）', () => {
  const root = tempRoot()
  const config = normalizeConfig({
    root,
    scopes: [{ id: 'personal', dir: 'personal', paths: [join(root, 'private')] }],
  })
  const resolved = resolveScopes(config, join(root, 'public'))
  assert.deepEqual(resolved.active, [])
  assert.equal(resolved.primary, undefined)
})

test('项目名按目录名，允许覆盖并清理非法字符', () => {
  assert.equal(projectKeyFor('/Users/me/code/my-app'), 'my-app')
  assert.equal(projectKeyFor('/Users/me/code/a b'), 'a-b')
  assert.equal(projectKeyFor('/Users/me/code/项目'), '项目')
  assert.equal(projectKeyFor('/Users/me/code/x', { '/Users/me/code/x': 'fixed' }), 'fixed')
})

test('配置校验会指出具体问题', () => {
  const root = tempRoot()
  assert.throws(() => normalizeConfig({ root, scopes: [] }), /non-empty/)
  assert.throws(
    () => normalizeConfig({ root, scopes: [{ id: 'A', dir: 'x', always: true }] }),
    /must match/,
  )
  assert.throws(
    () => normalizeConfig({ root, scopes: [{ id: 'x', dir: 'x' }] }),
    /neither always-on nor bound/,
  )
  assert.throws(
    () => normalizeConfig({ root, scopes: [{ id: 'x', dir: 'x', always: true }, { id: 'x', dir: 'y', always: true }] }),
    /duplicate/,
  )
  assert.throws(() => normalizeConfig({ root, budgetChars: 10 }), /budgetChars/)
  assert.throws(() => normalizeConfig({ root, denyPatterns: ['('] }), /invalid regular expression/)
})

test('scope 目录会被创建出来之前也能解析（不要求目录存在）', () => {
  const root = tempRoot()
  const config = normalizeConfig({
    root,
    scopes: [{ id: 'memory', dir: join(root, 'missing', 'deep'), always: true }],
  })
  assert.equal(config.scopes[0].dir, join(root, 'missing', 'deep'))
  mkdirSync(join(root, 'missing', 'deep'), { recursive: true })
})
