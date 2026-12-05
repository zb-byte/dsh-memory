/**
 * 常驻系统提示：画像 + 当前范围索引，按字符预算硬截断。
 * 预算只在配置里改（budgetChars），不再靠「大致 2-3K token」的约定。
 */
import { readText, readIndex } from './store.js'
import { join } from 'node:path'

const HEADER = [
  '## Memory',
  'Durable notes are Markdown files under the configured memory scopes. Before asking the user to repeat an earlier decision, preference, or pitfall, call memory_search. Store durable facts with memory_write, and call memory_context for the current index.',
  'Never write secrets, passwords, or private keys into memory; record only environment variable names.',
].join('\n')

function clip(text, max, label) {
  const trimmed = text.trim()
  if (trimmed === '') return ''
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, Math.max(0, max - 24))}\n…（${label}已截断）`
}

function indexBody(scope) {
  return readIndex(scope)
    .split('\n')
    .filter((line) => line.trim() !== '' && line.trim() !== '# 索引')
    .join('\n')
}

/**
 * @param {{config: object, cwd?: string, resolved: {active: object[], primary?: object, project?: string}}} input
 * @returns {string} 空串表示这次不注入（没有可用范围）
 */
export function buildDigest({ config, cwd, resolved }) {
  if (resolved.active.length === 0) return ''
  const budget = config.budgetChars
  const parts = [HEADER]
  if (cwd !== undefined) parts.push(`Session directory: ${cwd}`)
  if (resolved.primary !== undefined) parts.push(`Primary scope: ${resolved.primary.id}`)

  const profile = readText(config.profile)
  if (profile.trim() !== '') parts.push(`### Profile\n${clip(profile, Math.min(1800, Math.floor(budget * 0.3)), '画像')}`)

  if (resolved.primary !== undefined && resolved.project !== undefined) {
    const body = indexBody({ dir: join(resolved.primary.dir, 'projects', resolved.project) })
    if (body !== '') parts.push(`### Project index: ${resolved.project}\n${clip(body, Math.min(2000, Math.floor(budget * 0.3)), '项目索引')}`)
  }

  const rest = Math.max(0, budget - parts.join('\n\n').length)
  const perScope = Math.max(200, Math.floor(rest / Math.max(1, resolved.active.length)) - 80)
  for (const scope of resolved.active) {
    const body = indexBody(scope)
    if (body !== '') parts.push(`### Index: ${scope.id}\n${clip(body, perScope, `${scope.id} 索引`)}`)
  }

  const text = parts.join('\n\n')
  return text.length > budget ? `${text.slice(0, budget - 24)}\n…（系统提示已截断）` : text
}
