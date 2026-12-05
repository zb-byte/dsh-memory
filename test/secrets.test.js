import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scanText } from '../src/secrets.js'

test('下划线结尾的键名也能拦住', () => {
  for (const line of [
    'GITLAB_TOKEN=glpat-abcdefghij1234567890',
    'LLM_API_KEY: sk-abcdefghijklmnopqrstuvwxyz',
    'NEXUS_PASSWORD=NexusPass123',
    'export API_SECRET=abcd1234efgh5678',
    '密码：Abc12345xyz',
    '口令=hello12345',
  ]) {
    assert.ok(scanText(line).length > 0, `should flag: ${line}`)
  }
})

test('常见 token 格式照样命中', () => {
  const samples = [
    'ghp_abcdefghijklmnopqrstuvwxyz0123456789',
    'AKIAIOSFODNN7EXAMPLE',
    'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U',
    'https://user:pass@example.com',
  ]
  for (const sample of samples) assert.ok(scanText(sample).length > 0, `should flag: ${sample}`)
})

test('变量名和占位符放行', () => {
  const samples = [
    'token: ${GITLAB_TOKEN}',
    'api_key = $API_KEY',
    'password: <your-password>',
    'secret: {{ vault_secret }}',
    'token = process.env.TOKEN',
    '密码：见环境变量',
    'GITLAB_TOKEN=env',
  ]
  for (const sample of samples) assert.equal(scanText(sample).length, 0, `should allow: ${sample}`)
})

test('memory-allow 可以单行豁免', () => {
  assert.equal(scanText('token=abcd1234  // memory-allow 示例值').length, 0)
})

test('身份证号和银行卡号', () => {
  assert.ok(scanText('证件 110101199003071234').length > 0)
  assert.ok(scanText('卡号 6222021234567890128').length > 0)
  assert.equal(scanText('订单号 202612050001').length, 0)
})

test('返回命中行号与类别', () => {
  const hits = scanText('第一行\nGITLAB_TOKEN=glpat-abcdefghij1234567890\n第三行')
  assert.ok(hits.length >= 1)
  assert.equal(hits[0].line, 2)
  assert.ok(hits.some((hit) => /token/i.test(hit.kind)))
})
