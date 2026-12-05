import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  deleteFiles,
  findMatches,
  layout,
  readIndex,
  readMemory,
  searchMemory,
  writeMemory,
} from '../src/store.js'

function tempScope() {
  return { id: 'test', dir: mkdtempSync(join(tmpdir(), 'dsh-memory-store-')) }
}

test('写通用条目会建文件、补索引、能搜到', () => {
  const scope = tempScope()
  const { file, updating } = writeMemory(scope, undefined, {
    name: 'prefers-short',
    type: 'user',
    description: '回答尽量短',
    content: '用户偏好简短回答，不要先铺垫。',
  })
  assert.equal(updating, false)
  assert.ok(existsSync(file))
  const text = readFileSync(file, 'utf8')
  assert.match(text, /^---\n/)
  assert.match(text, /name: prefers-short/)
  assert.match(text, /type: user/)
  assert.match(text, /source: dsh/)

  const index = readIndex(scope)
  assert.match(index, /- \[prefers-short\]\(memories\/prefers-short\.md\) — 回答尽量短/)

  const hits = searchMemory([scope], undefined, '简短')
  assert.equal(hits.length, 1)
  assert.ok(readMemory(file).body.includes('简短回答'))
})

test('写项目条目会建项目索引和根索引里的项目行', () => {
  const scope = tempScope()
  const { file } = writeMemory(scope, 'demo', {
    name: 'deploy-flow',
    content: '部署走 develop 分支，先跑测试再发布。',
  })
  assert.ok(file.endsWith(join('projects', 'demo', 'deploy-flow.md')))
  const projectIndex = join(layout(scope).projects, 'demo', 'MEMORY.md')
  assert.match(readFileSync(projectIndex, 'utf8'), /- \[deploy-flow\]\(deploy-flow\.md\)/)
  assert.match(readIndex(scope), /- \[demo\]\(projects\/demo\/MEMORY\.md\) — 1 条/)
})

test('同名写入是更新，不是新增', () => {
  const scope = tempScope()
  writeMemory(scope, undefined, { name: 'same', content: '第一版' })
  const second = writeMemory(scope, undefined, { name: 'same', content: '第二版' })
  assert.equal(second.updating, true)
  assert.equal(readdirSync(layout(scope).memories).filter((name) => name.endsWith('.md')).length, 1)
  assert.match(readMemory(second.file).body, /第二版/)
})

test('更新旧条目时保留未知的顶层字段', () => {
  const scope = tempScope()
  const dir = layout(scope).memories
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    join(dir, 'legacy.md'),
    '---\nname: legacy\ndescription: 旧条目\ntype: user\nupdated: 2026-01-01\noriginSessionId: abc\n---\n旧内容\n',
    'utf8',
  )
  const { file, updating } = writeMemory(scope, undefined, { name: 'legacy', content: '新内容' })
  assert.equal(updating, true)
  const text = readFileSync(file, 'utf8')
  const today = new Date()
  const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  assert.match(text, new RegExp(`updated: ${stamp}`))
  assert.match(text, /originSessionId: abc/)
  assert.match(text, /新内容/)
})

test('不给名字时生成唯一文件名', () => {
  const scope = tempScope()
  const first = writeMemory(scope, undefined, { content: '没有名字的一条' })
  const second = writeMemory(scope, undefined, { content: '没有名字的另一条' })
  assert.notEqual(first.file, second.file)
  assert.match(first.file, /m-\d{8}-[0-9a-f]{6}\.md$/)
})

test('疑似密钥直接拒绝，不落盘', () => {
  const scope = tempScope()
  assert.throws(
    () => writeMemory(scope, undefined, { content: 'GITLAB_TOKEN=glpat-abcdefghij1234567890' }),
    /拒绝写入/,
  )
  assert.equal(existsSync(layout(scope).memories), false)
})

test('新增自定义 denyPatterns 生效', () => {
  const scope = tempScope()
  assert.throws(
    () => writeMemory(scope, undefined, { content: '这是内部代号 ZEBRA-42' }, { denyPatterns: [/ZEBRA-\d+/] }),
    /自定义规则/,
  )
})

test('忘掉一条会删文件和索引行', () => {
  const scope = tempScope()
  const { file } = writeMemory(scope, undefined, { name: 'temp', content: '这条以后要删掉' })
  const matches = findMatches([scope], undefined, '以后要删')
  assert.equal(matches.length, 1)
  const { removed } = deleteFiles([scope], [file])
  assert.deepEqual(removed, [file])
  assert.equal(existsSync(file), false)
  assert.doesNotMatch(readIndex(scope), /temp/)
})

test('删除项目条目会更新项目计数', () => {
  const scope = tempScope()
  const a = writeMemory(scope, 'p', { name: 'a', content: '一条项目记忆' })
  writeMemory(scope, 'p', { name: 'b', content: '另一条项目记忆' })
  assert.match(readIndex(scope), /- \[p\]\(projects\/p\/MEMORY\.md\) — 2 条/)
  deleteFiles([scope], [a.file])
  assert.match(readIndex(scope), /- \[p\]\(projects\/p\/MEMORY\.md\) — 1 条/)
})

test('非法项目名会被拒绝', () => {
  const scope = tempScope()
  assert.throws(() => writeMemory(scope, '../escape', { content: 'x' }), /invalid project name/)
})

test('搜索只覆盖通用区和当前项目', () => {
  const scope = tempScope()
  writeMemory(scope, 'mine', { name: 'in-project', content: '只在 mine 项目里' })
  writeMemory(scope, 'other', { name: 'elsewhere', content: '只在 other 项目里' })
  assert.equal(searchMemory([scope], 'mine', '只在 mine 项目里').length, 1)
  assert.equal(searchMemory([scope], 'mine', '只在 other 项目里').length, 0)
})
