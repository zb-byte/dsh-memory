/**
 * 范围解析：当前目录能看到哪些 scope、项目名是什么。
 *
 * 两条硬规则：
 * 1. 路径按最长前缀匹配；匹配不到的 scope 一律不激活（fail-closed），不再有「拿不准就算个人」。
 * 2. 一个目录同时命中多个 scope 时，前缀更长的赢；都没命中就只剩 always 的 scope。
 */
import { basename, isAbsolute, relative, sep } from 'node:path'

const CASELESS = process.platform === 'darwin' || process.platform === 'win32'

function samePath(a, b) {
  return CASELESS ? a.toLowerCase() === b.toLowerCase() : a === b
}

/** child 在 parent 之下时返回 parent 的字符长度，否则 -1。child 等于 parent 也算命中。 */
export function prefixLength(child, parent) {
  if (typeof child !== 'string' || typeof parent !== 'string') return -1
  const rel = relative(parent, child)
  if (rel === '') return parent.length
  if (rel.startsWith('..') || isAbsolute(rel)) return -1
  // 只需要一个可比较的长度：父目录越长越具体。分隔符不参与计算。
  return parent.length + 1
}

/** 目录名转项目名：保留字母数字和 . _ -，其余换成 -。 */
export function projectKeyFor(cwd, overrides = {}) {
  if (!cwd) return undefined
  const exact = overrides[cwd]
  if (typeof exact === 'string' && exact !== '') return exact
  const key = basename(cwd)
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
  return key === '' ? 'default' : key
}

/**
 * @param {object} config normalizeConfig 的结果
 * @param {string|undefined} cwd 会话目录
 * @returns {{cwd: string|undefined, active: object[], primary: object|undefined, project: string|undefined}}
 */
export function resolveScopes(config, cwd) {
  const always = []
  let pathScope
  let best = -1

  for (const scope of config.scopes) {
    if (scope.always) always.push(scope)
    if (cwd === undefined) continue
    for (const path of scope.paths) {
      const candidate = prefixLength(cwd, path)
      if (candidate > best) {
        best = candidate
        pathScope = scope
      }
    }
  }

  // 只激活「最具体的那一个」路径 scope：personal 嵌在 work 之下时，personal 目录里
  // 看不到 work 的记忆。always 的 scope（例如 common）始终参与。
  const active = pathScope === undefined || always.includes(pathScope) ? [...always] : [...always, pathScope]
  const primary = pathScope ?? always[0]

  return {
    cwd,
    active,
    primary,
    // 只有命中路径的 scope 才有项目概念；只剩 always scope 时写通用区，不造 projects/<tmp> 这种目录。
    project: pathScope === undefined ? undefined : projectKeyFor(cwd, config.projects),
  }
}

/** 按 id 找 scope；找不到返回 undefined。 */
export function scopeById(config, id) {
  return config.scopes.find((scope) => scope.id === id)
}

/** 判断 cwd 是否落在某个 scope 的路径里（用于「这个 scope 能不能写」的提示）。 */
export function scopeMatches(scope, cwd) {
  if (scope.always) return true
  return scope.paths.some((path) => prefixLength(cwd, path) >= 0)
}

export { samePath }
