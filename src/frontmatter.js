/**
 * 极简 frontmatter：只认顶层的 `key: value`，嵌套块（例如 ZCode 写的 metadata:）原样跳过。
 * 不依赖 YAML 库，读旧条目、写新条目都够用。
 */

const KEY = /^([A-Za-z][A-Za-z0-9_-]*):(?:\s+(.*))?$/

function unquote(value) {
  const text = value.trim()
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    try {
      return JSON.parse(text)
    } catch {
      return text.slice(1, -1)
    }
  }
  if (text.length >= 2 && text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1)
  return text
}

function quote(value) {
  const plain = /^[A-Za-z0-9\u4e00-\u9fff（(]/.test(value)
  const risky = value.includes(': ') || value.includes(' #') || value.includes('"') || /[\n\r\t]/.test(value) || /^\s|\s$/.test(value)
  return plain && !risky ? value : JSON.stringify(value)
}

/** 解析 `---` 包起来的头部；没有头部时 data 为空。 */
export function parseFrontmatter(text) {
  if (typeof text !== 'string' || !text.startsWith('---')) return { data: {}, body: text ?? '' }
  const end = text.indexOf('\n---', 3)
  if (end < 0) return { data: {}, body: text }
  const header = text.slice(4, end)
  const body = text.slice(text.indexOf('\n', end + 1) + 1)
  const data = {}
  let section = null
  for (const line of header.split('\n')) {
    if (line === '' || line.startsWith('#')) continue
    if (line.startsWith(' ') || line.startsWith('\t')) {
      // 只认一层嵌套：ZCode 写的 metadata: 下面有 type / node_type 等。
      if (section === null) continue
      const nested = KEY.exec(line.trim())
      if (nested !== null && data[section] !== null && typeof data[section] === 'object') {
        data[section][nested[1]] = unquote(nested[2] ?? '')
      }
      continue
    }
    const match = KEY.exec(line)
    if (match === null) {
      section = null
      continue
    }
    const value = match[2] ?? ''
    if (value.trim() === '' && match[1] === 'metadata') {
      section = 'metadata'
      data.metadata = {}
    } else {
      section = null
      data[match[1]] = value.trim() === '' ? '' : unquote(value)
    }
  }
  return { data, body }
}

/** 按固定顺序写头部，空字段省略。 */
export function stringifyFrontmatter(data, body) {
  const order = ['name', 'description', 'type', 'created', 'source', 'confidence', 'valid_until']
  const lines = []
  for (const key of order) {
    const value = data[key]
    if (value === undefined || value === null || value === '') continue
    lines.push(`${key}: ${quote(String(value))}`)
  }
  // 保留旧条目的其它顶层字段（例如 updated、originSessionId），更新时不丢。
  for (const [key, value] of Object.entries(data)) {
    if (order.includes(key) || key === 'metadata') continue
    if (value === undefined || value === null || typeof value === 'object' || String(value) === '') continue
    lines.push(`${key}: ${quote(String(value))}`)
  }
  if (data.metadata !== null && typeof data.metadata === 'object') {
    const nested = Object.entries(data.metadata).filter(([, value]) => value !== undefined && value !== null && String(value) !== '')
    if (nested.length > 0) {
      lines.push('metadata:')
      for (const [key, value] of nested) lines.push(`  ${key}: ${quote(String(value))}`)
    }
  }
  const text = body.replace(/^\n+/, '').replace(/\s+$/, '')
  return `---\n${lines.join('\n')}\n---\n${text}\n`
}

/** 取正文的第一段当一个可读的 description。 */
export function summarize(body, max = 160) {
  const line = body
    .split('\n')
    .map((item) => item.trim())
    .find((item) => item !== '' && item !== '---' && !item.startsWith('#'))
  if (line === undefined) return ''
  const plain = line.replace(/^[-*]\s+/, '').replace(/\s+/g, ' ')
  return plain.length > max ? `${plain.slice(0, max - 1)}…` : plain
}
