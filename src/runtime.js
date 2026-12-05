/**
 * 会话相关的取值：当前目录、可见范围、输出截断。
 */
import { resolveScopes } from './scope.js'

/** 取这次会话实际生效的目录；拿不到就返回 undefined（范围按 fail-closed 处理）。 */
export function cwdOf(ctx, agent, session) {
  const target = session ?? agent?.session
  if (target === undefined) return undefined
  const workingDirectory = ctx.get('workingDirectory')
  if (workingDirectory !== undefined) {
    try {
      const dir = workingDirectory.get(target)
      if (typeof dir === 'string' && dir !== '') return dir
    } catch {
      // 会话还没登记目录时继续走 header
    }
  }
  const header = target.header
  return typeof header?.cwd === 'string' ? header.cwd : undefined
}

/** 当前会话的范围快照。 */
export function scopeOf(ctx, config, agent, session) {
  const cwd = cwdOf(ctx, agent, session)
  return { cwd, ...resolveScopes(config, cwd) }
}

/** 把长文本压到 max 字符，保留结尾提示。 */
export function bound(text, max = 4000) {
  const value = String(text ?? '')
  if (value.length <= max) return value
  return `${value.slice(0, max - 20)}\n…（已截断）`
}
