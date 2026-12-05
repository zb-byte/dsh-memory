import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { normalizeConfig } from '../src/config.js'
import { overview } from '../src/insights.js'

function day(offset) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-insights-'))
  mkdirSync(join(root, 'work', 'memories'), { recursive: true })
  mkdirSync(join(root, 'work', 'projects', 'demo'), { recursive: true })
  mkdirSync(join(root, 'home', 'memories'), { recursive: true })

  writeFileSync(
    join(root, 'work', 'memories', 'pref.md'),
    `---\nname: pref\ndescription: 简短回答\ntype: user\ncreated: ${day(0)}\n---\n用中文。\n`,
    'utf8',
  )
  writeFileSync(
    join(root, 'work', 'memories', 'no-desc.md'),
    `---\nname: pref\ntype: feedback\ncreated: ${day(-10)}\n---\n`,
    'utf8',
  )
  writeFileSync(
    join(root, 'work', 'memories', 'big.md'),
    `---\nname: big\ndescription: 超大条目\ntype: reference\ncreated: ${day(-40)}\n---\n${'长'.repeat(6000)}\n`,
    'utf8',
  )
  writeFileSync(
    join(root, 'work', 'projects', 'demo', 'plan.md'),
    `---\nname: plan\ndescription: 项目计划\ntype: project\ncreated: ${day(-40)}\n---\n先做视图。\n`,
    'utf8',
  )
  writeFileSync(
    join(root, 'home', 'memories', 'note.md'),
    `---\nname: note\ndescription: 个人笔记\ntype: reference\ncreated: ${day(-3)}\n---\n随手记。\n`,
    'utf8',
  )
  writeFileSync(join(root, 'work', 'MEMORY.md'), '# 索引\n\n- [pref](memories/pref.md) — 简短回答\n', 'utf8')
  writeFileSync(join(root, 'work', 'projects', 'demo', 'MEMORY.md'), '# 索引\n\n- [plan](plan.md) — 项目计划\n', 'utf8')
  writeFileSync(join(root, 'home', 'MEMORY.md'), '# 索引\n', 'utf8')

  const config = normalizeConfig({
    root,
    scopes: [
      { id: 'work', dir: 'work', always: true },
      { id: 'home', dir: 'home', always: true },
    ],
  })
  return { root, config }
}

test('概览统计条目、项目、类型和活动', () => {
  const { root, config } = setup()
  const data = overview(config.scopes, root)

  assert.equal(data.total.entries, 5)
  assert.equal(data.total.projects, 1)
  assert.equal(data.total.scopes, 2)
  assert.equal(data.byType.user, 1)
  assert.equal(data.byType.feedback, 1)
  assert.equal(data.byType.project, 1)
  assert.equal(data.byType.reference, 2)
  assert.equal(data.byScope.find((scope) => scope.id === 'work').entries, 4)
  assert.equal(data.byScope.find((scope) => scope.id === 'home').entries, 1)
  assert.equal(data.byScope[0].activity.length, 14)
  assert.equal(data.activity.length, 56)
  assert.equal(data.recent.length, 5)
  assert.equal(data.projects[0].key, 'demo')
})

test('健康检查能发现索引滞后、缺描述、超大文件和重名', () => {
  const { root, config } = setup()
  const data = overview(config.scopes, root)

  assert.equal(data.health.missingDescriptions, 1)
  assert.equal(data.health.oversized, 1)
  assert.equal(data.health.duplicateNames, 1)
  assert.equal(data.health.staleIndexes, 3) // no-desc.md、big.md、note.md 都不在索引里
})

test('7 天 / 30 天新增按 created 计算', () => {
  const { root, config } = setup()
  const data = overview(config.scopes, root)
  assert.equal(data.total.added7, 2) // 今天 + 3 天前
  assert.equal(data.total.added30, 3) // 加上 10 天前
})
