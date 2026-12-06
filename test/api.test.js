import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { normalizeConfig } from '../src/config.js'
import { dispatch, registerMemoryApi, ROUTE } from '../src/api.js'

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-memory-api-'))
  mkdirSync(join(root, 'work', 'memories'), { recursive: true })
  mkdirSync(join(root, 'work', 'projects', 'demo'), { recursive: true })
  writeFileSync(
    join(root, 'work', 'memories', 'note.md'),
    '---\nname: note\ndescription: 一条笔记\n---\n记住这件事。\n',
    'utf8',
  )
  writeFileSync(
    join(root, 'work', 'projects', 'demo', 'plan.md'),
    '---\nname: plan\ndescription: 项目计划\n---\n先做视图。\n',
    'utf8',
  )
  const config = normalizeConfig({
    root,
    scopes: [{ id: 'work', dir: 'work', always: true }],
  })
  return { root, config }
}

test('catalog / entries / read / search 四个动作', () => {
  const { config } = setup()

  const catalog = dispatch(config, { action: 'catalog' })
  assert.equal(catalog.scopes.length, 1)
  assert.equal(catalog.scopes[0].id, 'work')
  assert.equal(catalog.scopes[0].entries[0].name, 'note')
  assert.equal(catalog.scopes[0].projects[0].key, 'demo')

  const entries = dispatch(config, { action: 'entries', scope: 'work', project: 'demo' })
  assert.equal(entries.entries[0].name, 'plan')

  const read = dispatch(config, { action: 'read', scope: 'work', file: 'projects/demo/plan.md' })
  assert.match(read.content, /先做视图/)

  const search = dispatch(config, { action: 'search', query: '视图' })
  assert.equal(search.results.length, 1)
  assert.equal(search.results[0].file, 'projects/demo/plan.md')
})

test('overview 动作返回仪表盘数据', () => {
  const { config } = setup()
  const data = dispatch(config, { action: 'overview' })
  assert.equal(data.total.entries, 2)
  assert.equal(data.total.projects, 1)
  assert.equal(data.activity.length, 56)
  assert.equal(data.entries.length, 2)
})

test('session 动作提取当前会话的记忆活动并补上 scope', () => {
  const { root, config } = setup()
  const file = join(root, 'work', 'projects', 'demo', 'plan.md')
  const events = [
    {
      type: 'tool/call',
      time: 0.5,
      data: { turn: 1, step: 1, callId: 'c0', name: 'memory_search', arguments: JSON.stringify({ query: 'x' }) },
    },
    {
      type: 'tool/result',
      time: 0.6,
      data: { turn: 1, step: 1, message: { toolCallId: 'c0', content: [{ type: 'text', text: '[work] /root/a.md:1 — hit' }] } },
    },
    {
      type: 'tool/call',
      time: 1,
      data: { turn: 1, step: 1, callId: 'c1', name: 'memory_write', arguments: JSON.stringify({ name: 'plan', type: 'project' }) },
    },
    {
      type: 'tool/result',
      time: 2,
      data: { turn: 1, step: 1, message: { toolCallId: 'c1', content: [{ type: 'text', text: `Saved ${file} (work/demo).` }] } },
    },
  ]
  const session = { id: 's1', header: { cwd: root }, snapshotEvents: () => events }
  const ctx = { get: (name) => (name === 'sessions' ? { get: () => session } : undefined) }
  const data = dispatch(config, { action: 'session', sessionId: 's1' }, ctx)
  assert.equal(data.counts.write, 1)
  const search = data.calls.find((call) => call.name === 'memory_search')
  assert.deepEqual(search.meta.searchedScopes, ['work'])
  assert.equal(data.writes[0].scope, 'work')
  assert.equal(data.writes[0].relative, 'projects/demo/plan.md')
  assert.deepEqual(data.injection.scopes, ['work'])
  assert.ok(data.injection.chars > 0)
  assert.equal(data.injection.budget, config.budgetChars)
  assert.equal(typeof data.injection.truncated, 'boolean')
  assert.match(data.injection.digest, /## Memory/)
})

test('未知动作和未知 scope 报错', () => {
  const { config } = setup()
  assert.throws(() => dispatch(config, { action: 'nope' }), /unknown action/)
  assert.throws(() => dispatch(config, { action: 'read', scope: 'missing', file: 'x.md' }), /unknown scope/)
})

test('注册的 POST 路由返回 JSON 信封', async () => {
  const { config } = setup()
  let registered
  const ctx = {
    inject(dependencies, callback) {
      assert.equal(Array.from(dependencies).join(','), 'connection,sessions')
      callback(ctx)
    },
    get(name) {
      if (name !== 'connection') return undefined
      return {
        fetch: {
          register(route) {
            registered = route
            return () => Promise.resolve()
          },
        },
      }
    },
    effect(callback) {
      callback()
    },
  }

  registerMemoryApi(ctx, config)
  assert.equal(registered.path, ROUTE)
  assert.deepEqual(registered.methods, ['POST'])

  const ok = await registered.fetch(
    new Request('http://localhost' + ROUTE, { method: 'POST', body: JSON.stringify({ action: 'search', query: '视图' }) }),
  )
  assert.equal(ok.status, 200)
  const payload = await ok.json()
  assert.equal(payload.ok, true)
  assert.equal(payload.value.results.length, 1)

  const bad = await registered.fetch(
    new Request('http://localhost' + ROUTE, { method: 'POST', body: JSON.stringify({ action: 'nope' }) }),
  )
  assert.equal(bad.status, 400)
  assert.equal((await bad.json()).ok, false)
})

test('没有 connection 服务时静默跳过', () => {
  const { config } = setup()
  let called = false
  const ctx = {
    inject(dependencies, callback) {
      called = true
      callback(ctx)
    },
    get: () => undefined,
    effect: () => {
      throw new Error('must not register without connection')
    },
  }
  registerMemoryApi(ctx, config)
  assert.equal(called, true)
})
