import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseFrontmatter, stringifyFrontmatter } from '../src/frontmatter.js'

test('顶层字段和一层嵌套的 metadata 都能读', () => {
  const text = [
    '---',
    'name: nested',
    'description: 说明',
    'metadata:',
    '  type: user',
    '  node_type: memory',
    '  originSessionId: abc',
    'created: 2026-12-01',
    '---',
    '正文',
  ].join('\n')
  const { data, body } = parseFrontmatter(text)
  assert.equal(data.name, 'nested')
  assert.equal(data.description, '说明')
  assert.equal(data.created, '2026-12-01')
  assert.deepEqual(data.metadata, { type: 'user', node_type: 'memory', originSessionId: 'abc' })
  assert.equal(body.trim(), '正文')
})

test('空的标量字段保持空字符串，不会被当成嵌套块', () => {
  const text = ['---', 'name: x', 'valid_until:', 'description:', '---', '正文'].join('\n')
  const { data } = parseFrontmatter(text)
  assert.equal(data.valid_until, '')
  assert.equal(data.description, '')
})

test('写出的头部保持扁平，metadata 原样保留', () => {
  const text = stringifyFrontmatter(
    { name: 'x', description: 'y', type: 'user', metadata: { type: 'user', node_type: 'memory' } },
    '正文',
  )
  assert.match(text, /name: x/)
  assert.match(text, /type: user/)
  assert.match(text, /metadata:\n  type: user\n  node_type: memory/)
  assert.ok(text.endsWith('正文\n'))
  const round = parseFrontmatter(text)
  assert.equal(round.data.metadata.type, 'user')
})
