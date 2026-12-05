/**
 * 单个会话里的记忆活动：从 Session 事件日志里提取 memory_* 工具调用和写入结果。
 * 只读；不看别的会话，也不依赖插件自己记状态。
 */

import { CONTEXT_RESULT_CHARS, SEARCH_RESULT_CHARS } from './limits.js'

const MEMORY_TOOLS = new Set(['memory_context', 'memory_search', 'memory_write', 'memory_forget'])
const RESULT_LIMIT = 8000

function parseArgs(raw) {
  if (typeof raw !== 'string' || raw === '') return {}
  try {
    const value = JSON.parse(raw)
    return value !== null && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

function textOf(message) {
  const blocks = message?.content
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

function trim(text) {
  const value = String(text ?? '').trim()
  return value.length > RESULT_LIMIT ? `${value.slice(0, RESULT_LIMIT - 1)}…` : value
}

function parseHits(text) {
  const hits = []
  for (const line of text.split('\n')) {
    const match = /^\[([^\]]+)\] (.+):(\d+) — (.*)$/.exec(line)
    if (match !== null) hits.push({ scope: match[1], file: match[2], line: Number(match[3]), text: match[4] })
  }
  return hits
}

function firstMatch(text, pattern) {
  const match = pattern.exec(text)
  return match === null ? '' : match[1]
}

/** 给 UI 用的派生信息：召回、截断、字符数。 */
function describe(call) {
  const text = call.result?.text ?? ''
  const base = { chars: text.length, truncated: text.includes('（已截断）') }
  if (call.name === 'memory_search') {
    const hits = parseHits(text)
    return {
      ...base,
      cap: SEARCH_RESULT_CHARS,
      hits,
      files: new Set(hits.map((hit) => hit.file)).size,
      scopes: [...new Set(hits.map((hit) => hit.scope))],
      noMatch: text.startsWith('No memory matched'),
    }
  }
  if (call.name === 'memory_context') {
    const scopes = firstMatch(text, /^Visible scopes: (.*)$/m)
      .split(',')
      .map((scope) => scope.trim())
      .filter((scope) => scope !== '' && scope !== '(none)')
    return {
      ...base,
      cap: CONTEXT_RESULT_CHARS,
      scopes,
      indexes: (text.match(/^## Index: /gm) ?? []).length,
      primary: firstMatch(text, /^Primary scope: (.*)$/m),
      project: firstMatch(text, /^Project: (.*)$/m),
    }
  }
  if (call.name === 'memory_forget') {
    const deleted = text
      .split('\n')
      .filter((line) => line.trim().endsWith('.md'))
      .map((line) => line.trim())
    return {
      ...base,
      found: Number(firstMatch(text, /Found (\d+) file/)) || 0,
      deleted,
    }
  }
  return { ...base, contentChars: call.args.contentChars ?? 0, contentPreview: call.args.contentPreview ?? '' }
}

function writeOf(call) {
  const args = call.args
  const result = call.result?.text ?? ''
  const match = /^(?:Saved|Updated) (.+?) \(([^)]*)\)/.exec(result)
  return {
    name: args.name ?? (match === null ? '' : match[1].split('/').pop().replace(/\.md$/, '')),
    description: args.description ?? '',
    type: args.type ?? 'reference',
    where: match?.[2] ?? '',
    file: match?.[1] ?? '',
    updating: result.startsWith('Updated'),
    time: call.time,
    turn: call.turn,
    step: call.step,
  }
}

/**
 * @param {object} session Session 实例（需要 header 和 snapshotEvents）
 * @returns {{sessionId: string, cwd: string, calls: object[], writes: object[], counts: object}}
 */
export function sessionActivity(session) {
  const events = typeof session.snapshotEvents === 'function' ? session.snapshotEvents() : []
  const calls = new Map()
  const ordered = []

  for (const event of events) {
    if (event.type === 'tool/call') {
      const name = event.data.name
      if (!MEMORY_TOOLS.has(name)) continue
      const args = parseArgs(event.data.arguments)
      if (name === 'memory_write') {
        const content = String(args.content ?? '')
        args.contentChars = content.length
        args.contentPreview = content.length > 2000 ? `${content.slice(0, 2000)}…` : content
        delete args.content
      }
      const call = {
        id: event.data.callId,
        name,
        turn: event.data.turn,
        step: event.data.step,
        time: event.time,
        args,
        result: null,
      }
      calls.set(call.id, call)
      ordered.push(call)
    } else if (event.type === 'tool/result') {
      const call = calls.get(event.data.message?.toolCallId)
      if (call === undefined) continue
      call.result = {
        time: event.time,
        isError: event.data.message?.isError === true,
        text: trim(textOf(event.data.message)),
      }
      call.meta = describe(call)
    }
  }

  ordered.sort((a, b) => a.time - b.time)
  const counts = { total: ordered.length, context: 0, search: 0, write: 0, forget: 0 }
  for (const call of ordered) {
    if (call.name === 'memory_context') counts.context += 1
    else if (call.name === 'memory_search') counts.search += 1
    else if (call.name === 'memory_write') counts.write += 1
    else if (call.name === 'memory_forget') counts.forget += 1
  }

  return {
    sessionId: session.id ?? session.header?.id ?? '',
    cwd: session.header?.cwd ?? '',
    calls: ordered,
    writes: ordered.filter((call) => call.name === 'memory_write').map(writeOf),
    counts,
  }
}
