import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sessionActivity } from '../src/session.js'

function fakeSession(events) {
  return { id: 'session-1', header: { cwd: '/tmp/demo' }, snapshotEvents: () => events }
}

const searchCall = {
  type: 'tool/call',
  seq: 1,
  time: 100,
  data: { turn: 1, step: 2, callId: 'c1', name: 'memory_search', arguments: '{"query":"16GB"}' },
}
const searchResult = {
  type: 'tool/result',
  seq: 2,
  time: 110,
  data: {
    turn: 1,
    step: 2,
    message: { role: 'tool', toolCallId: 'c1', content: [{ type: 'text', text: 'hit one\nhit two' }] },
  },
}
const writeCall = {
  type: 'tool/call',
  seq: 3,
  time: 200,
  data: {
    turn: 2,
    step: 1,
    callId: 'c2',
    name: 'memory_write',
    arguments: JSON.stringify({ name: 'pref', description: '偏好', type: 'user', content: '用中文' }),
  },
}
const writeResult = {
  type: 'tool/result',
  seq: 4,
  time: 210,
  data: {
    turn: 2,
    step: 1,
    message: {
      role: 'tool',
      toolCallId: 'c2',
      content: [{ type: 'text', text: 'Saved /root/work/projects/iota/pref.md (work/iota).' }],
    },
  },
}
const otherCall = {
  type: 'tool/call',
  seq: 5,
  time: 300,
  data: { turn: 3, step: 1, callId: 'c3', name: 'bash', arguments: '{}' },
}

test('只提取 memory_* 调用并配对结果', () => {
  const activity = sessionActivity(fakeSession([searchCall, searchResult, otherCall, writeCall, writeResult]))
  assert.equal(activity.sessionId, 'session-1')
  assert.equal(activity.cwd, '/tmp/demo')
  assert.equal(activity.calls.length, 2)
  assert.deepEqual(activity.counts, { total: 2, context: 0, search: 1, write: 1, forget: 0 })
  const search = activity.calls.find((call) => call.name === 'memory_search')
  assert.equal(search.args.query, '16GB')
  assert.equal(search.result.text, 'hit one\nhit two')
  assert.equal(search.result.isError, false)
  assert.equal(search.meta.chars, 'hit one\nhit two'.length)
  assert.equal(search.meta.hits.length, 0)
})

test('写入结果解析出文件、范围和是否更新', () => {
  const activity = sessionActivity(fakeSession([writeCall, writeResult]))
  assert.equal(activity.writes.length, 1)
  const write = activity.writes[0]
  assert.equal(write.name, 'pref')
  assert.equal(write.description, '偏好')
  assert.equal(write.type, 'user')
  assert.equal(write.file, '/root/work/projects/iota/pref.md')
  assert.equal(write.where, 'work/iota')
  assert.equal(write.updating, false)
  const call = activity.calls[0]
  assert.equal(call.args.content, undefined)
  assert.equal(call.meta.contentChars, '用中文'.length)
})

test('搜索召回行会解析成 scope / 文件 / 行号', () => {
  const hit = {
    type: 'tool/result',
    seq: 2,
    time: 110,
    data: {
      turn: 1,
      step: 2,
      message: {
        role: 'tool',
        toolCallId: 'c1',
        content: [{ type: 'text', text: '[common] /root/a.md:3 — hello\n[work] /root/b.md:9 — world' }],
      },
    },
  }
  const activity = sessionActivity(fakeSession([searchCall, hit]))
  const meta = activity.calls[0].meta
  assert.equal(meta.hits.length, 2)
  assert.deepEqual(meta.scopes, ['common', 'work'])
  assert.equal(meta.files, 2)
  assert.equal(meta.cap, 5000)
  assert.equal(meta.truncated, false)
})

test('没有结果时保留 pending 状态', () => {
  const activity = sessionActivity(fakeSession([searchCall]))
  assert.equal(activity.calls[0].result, null)
})
