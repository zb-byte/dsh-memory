import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'

function fakeContext() {
  const tools = []
  let section
  const ctx = {
    sections: [],
    get: () => undefined,
    inject(_dependencies, callback) {
      callback(ctx)
    },
    systemPrompt: {
      section(value) {
        section = value
        ctx.sections.push(value)
        return () => {}
      },
    },
    tools: {
      register(definition) {
        tools.push(definition)
        return () => {}
      },
    },
  }
  return { ctx, tools, section: () => section }
}

function seed(root) {
  mkdirSync(join(root, 'common', 'memories'), { recursive: true })
  writeFileSync(join(root, 'PROFILE.md'), '# 画像\n\n- 用中文回答\n', 'utf8')
  writeFileSync(join(root, 'common', 'MEMORY.md'), '# 索引\n\n- [a](memories/a.md) — 通用事实\n', 'utf8')
}

test('apply 注册一个系统提示段和四个工具', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-plugin-'))
  seed(root)
  const { ctx, tools, section } = fakeContext()
  apply(ctx, { root, scopes: [{ id: 'common', dir: 'common', always: true }] })
  assert.equal(ctx.sections.length, 1)
  assert.equal(section().name, 'memory:durable')
  assert.deepEqual(
    tools.map((tool) => tool.name).sort(),
    ['memory_context', 'memory_forget', 'memory_search', 'memory_write'],
  )
  for (const tool of tools) {
    assert.equal(typeof tool.execute, 'function')
    assert.equal(tool.output.schema.type, 'string')
  }
})

test('没有 agent 时不注入提示', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-plugin-'))
  seed(root)
  const { ctx, section } = fakeContext()
  apply(ctx, { root, scopes: [{ id: 'common', dir: 'common', always: true }] })
  assert.equal(section().text({}), '')
})

test('有 agent 时注入画像和索引', () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-plugin-'))
  seed(root)
  const { ctx, section } = fakeContext()
  apply(ctx, { root, scopes: [{ id: 'common', dir: 'common', always: true }] })
  const text = section().text({ agent: { session: { header: { cwd: join(root, 'anywhere') } } } })
  assert.match(text, /用中文回答/)
  assert.match(text, /通用事实/)
})

test('工具能在没有工作目录服务时退回 session header', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-plugin-'))
  seed(root)
  const { ctx, tools } = fakeContext()
  apply(ctx, { root, scopes: [{ id: 'common', dir: 'common', always: true }] })
  const write = tools.find((tool) => tool.name === 'memory_write')
  const exec = { agent: { session: { header: { cwd: join(root, 'proj') } } }, signal: AbortSignal.abort() }
  const result = await write.execute({ content: '项目里的一条记忆' }, exec)
  assert.match(result, /Saved/)
  const search = tools.find((tool) => tool.name === 'memory_search')
  const found = await search.execute({ query: '一条记忆' }, exec)
  assert.match(found, /项目里的一条记忆/)
})
