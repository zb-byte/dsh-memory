/**
 * 给 Web 视图用的只读接口。
 *
 * 路由挂在 connection.fetch 上，和页面同源、走同一套浏览器鉴权；
 * 只接受三个动作：catalog（目录）、read（读一条）、search（全库搜）。
 */
import { relative } from 'node:path'
import { catalog, listEntries, readEntry, searchAll } from './catalog.js'
import { overview } from './insights.js'
import { sessionActivity } from './session.js'
import { resolveScopes } from './scope.js'
import { buildDigest } from './digest.js'
import { readText } from './store.js'

export const ROUTE = '/api/dsh-memory/query'

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function scopeOf(config, id) {
  const scope = config.scopes.find((item) => item.id === id)
  if (scope === undefined) throw new Error(`unknown scope ${JSON.stringify(id)}`)
  return scope
}

/** 纯函数，测试和路由共用。 */
export function dispatch(config, body, ctx) {
  const action = body?.action
  if (action === 'overview') {
    return overview(config.scopes, config.root)
  }
  if (action === 'catalog') {
    return { root: config.root, scopes: catalog(config.scopes) }
  }
  if (action === 'read') {
    const scope = scopeOf(config, body.scope)
    return { file: body.file, content: readEntry(scope, body.file) }
  }
  if (action === 'entries') {
    const scope = scopeOf(config, body.scope)
    return { entries: listEntries(scope, body.project === undefined || body.project === '' ? undefined : body.project) }
  }
  if (action === 'session') {
    const sessionId = String(body.sessionId ?? '')
    if (sessionId === '') throw new Error('sessionId is required')
    const sessions = ctx?.get?.('sessions') ?? ctx?.sessions
    const session = sessions?.get?.(sessionId)
    if (session === undefined) throw new Error('session not found')
    const data = sessionActivity(session)
    const cwd = session.header?.cwd
    const resolved = resolveScopes(config, cwd)
    const digest = buildDigest({ config, cwd, resolved })
    data.injection = {
      cwd: cwd ?? '',
      scopes: resolved.active.map((scope) => scope.id),
      primary: resolved.primary?.id ?? null,
      project: resolved.project ?? null,
      chars: digest.length,
      budget: config.budgetChars,
      truncated: digest.includes('（系统提示已截断）'),
      profileChars: readText(config.profile).length,
      digest,
    }
    const searchedScopes = resolved.active.map((scope) => scope.id)
    for (const call of data.calls) {
      if (call.name === 'memory_search' && call.meta !== undefined) call.meta.searchedScopes = searchedScopes
    }
    for (const write of data.writes) {
      if (write.file === '') continue
      const scope = config.scopes.find((item) => write.file === item.dir || write.file.startsWith(`${item.dir}/`))
      if (scope !== undefined) {
        write.scope = scope.id
        write.relative = relative(scope.dir, write.file).split('\\').join('/')
      }
    }
    return data
  }
  if (action === 'search') {
    const query = String(body.query ?? '').trim()
    if (query === '') return { query, results: [] }
    if (query.length > 200) throw new Error('query is too long')
    return { query, results: searchAll(config.scopes, query) }
  }
  throw new Error(`unknown action ${JSON.stringify(action)}`)
}

/** 注册路由；等 connection 服务就绪，没有该服务时静默跳过（Host 仍可用）。 */
export function registerMemoryApi(ctx, config) {
  ctx.inject(['connection', 'sessions'], (scoped) => {
    const connection = scoped.get('connection')
    const register = connection?.fetch?.register
    if (typeof register !== 'function') return

    const handler = async (request) => {
      let body
      try {
        body = await request.json()
      } catch {
        return json({ ok: false, error: 'invalid JSON body' }, 400)
      }
      try {
        return json({ ok: true, value: dispatch(config, body, scoped) })
      } catch (error) {
        return json({ ok: false, error: String(error?.message ?? error) }, 400)
      }
    }

    scoped.effect(
      () => register.call(connection.fetch, { path: ROUTE, methods: ['POST'], requestBody: 'buffered', fetch: handler }),
      'dsh-memory: api',
    )
  })
}
