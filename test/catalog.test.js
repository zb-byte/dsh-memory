import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { catalog, listEntries, listProjects, readEntry, searchAll } from '../src/catalog.js'

function scopeWithFixtures() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-memory-catalog-'))
  mkdirSync(join(dir, 'memories'), { recursive: true })
  mkdirSync(join(dir, 'projects', 'alpha'), { recursive: true })
  mkdirSync(join(dir, 'projects', 'beta'), { recursive: true })
  writeFileSync(
    join(dir, 'memories', 'pref.md'),
    '---\nname: pref\ndescription: 简短回答\ntype: user\n---\n用户偏好简短回答。\n',
    'utf8',
  )
  writeFileSync(
    join(dir, 'projects', 'alpha', 'deploy.md'),
    '---\nname: deploy\ndescription: 部署流程\n---\n先跑测试再发布。\n',
    'utf8',
  )
  writeFileSync(join(dir, 'projects', 'alpha', 'MEMORY.md'), '# 索引\n', 'utf8')
  writeFileSync(
    join(dir, 'memories', 'legacy.md'),
    '---\nname: legacy\ndescription: 旧格式\nmetadata:\n  type: feedback\n---\n旧条目。\n',
    'utf8',
  )
  return { id: 'test', dir }
}

test('列条目、项目计数和目录', () => {
  const scope = scopeWithFixtures()
  const entries = listEntries(scope)
  assert.equal(entries.length, 2)
  const pref = entries.find((entry) => entry.name === 'pref')
  assert.equal(pref.description, '简短回答')
  assert.equal(pref.file, 'memories/pref.md')
  assert.equal(entries.find((entry) => entry.name === 'legacy').type, 'feedback')

  const projects = listProjects(scope)
  assert.deepEqual(projects.map(({ key, count }) => ({ key, count })), [
    { key: 'alpha', count: 1 },
    { key: 'beta', count: 0 },
  ])

  const tree = catalog([scope])
  assert.equal(tree[0].entries.length, 2)
  assert.equal(tree[0].projects[0].key, 'alpha')

  const alpha = listEntries(scope, 'alpha')
  assert.equal(alpha[0].file, 'projects/alpha/deploy.md')
})

test('全库搜索覆盖通用条目和所有项目', () => {
  const scope = scopeWithFixtures()
  const hits = searchAll([scope], '测试')
  assert.equal(hits.length, 1)
  assert.equal(hits[0].file, 'projects/alpha/deploy.md')
  assert.equal(hits[0].matches[0].line, 5)
})

test('读条目只允许 scope 内的 markdown', () => {
  const scope = scopeWithFixtures()
  const text = readEntry(scope, 'memories/pref.md')
  assert.match(text, /简短回答/)
  assert.throws(() => readEntry(scope, '../outside.md'), /invalid memory file/)
  assert.throws(() => readEntry(scope, 'memories/pref.txt'), /invalid memory file/)
  assert.throws(() => readEntry(scope, 'memories/missing.md'), /not found/)
})

test('指向 scope 外的软链不能读', () => {
  const scope = scopeWithFixtures()
  const outside = mkdtempSync(join(tmpdir(), 'dsh-memory-outside-'))
  writeFileSync(join(outside, 'secret.md'), 'secret', 'utf8')
  symlinkSync(join(outside, 'secret.md'), join(scope.dir, 'memories', 'link.md'))
  assert.throws(() => readEntry(scope, 'memories/link.md'), /invalid memory file/)
})

test('无效正则给出明确错误', () => {
  const scope = scopeWithFixtures()
  assert.throws(() => searchAll([scope], '('), /invalid search pattern/)
})
