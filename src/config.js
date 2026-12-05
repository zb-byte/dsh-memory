/**
 * 插件配置：默认值、路径展开、校验。
 *
 * 一个 scope 就是一份独立目录，目录里约定只有三样东西：
 *   MEMORY.md          索引
 *   memories/*.md      通用条目
 *   projects/<名字>/   项目条目 + 该项目的 MEMORY.md
 * 现有 m-memory 库、任何手写 Markdown 记忆目录都能直接用。
 */
import { homedir } from 'node:os'
import { isAbsolute, resolve } from 'node:path'

/** 默认配置：单目录、单 scope，装完就能写。 */
export const DEFAULT_CONFIG = {
  root: '~/.dsh-memory',
  profile: 'PROFILE.md',
  scopes: [{ id: 'memory', dir: '.', always: true }],
  budgetChars: 6000,
  autoCommit: false,
  readOnly: false,
  denyPatterns: [],
  projects: {},
}

/** 展开 ~ 和相对路径。 */
export function expandPath(value, base) {
  if (typeof value !== 'string' || value === '') throw new Error('path must be a non-empty string')
  let p = value
  if (p === '~') p = homedir()
  else if (p.startsWith('~/')) p = resolve(homedir(), p.slice(2))
  return isAbsolute(p) ? resolve(p) : resolve(base, p)
}

function normalizeScope(raw, index, root) {
  if (raw === null || typeof raw !== 'object') throw new Error(`scopes[${index}] must be an object`)
  const id = raw.id
  if (typeof id !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(id)) {
    throw new Error(`scopes[${index}].id must match /^[a-z][a-z0-9_-]*$/, got ${JSON.stringify(id)}`)
  }
  const always = raw.always === true
  const paths = raw.paths === undefined ? [] : raw.paths
  if (!Array.isArray(paths) || paths.some((p) => typeof p !== 'string' || p === '')) {
    throw new Error(`scopes[${index}].paths must be an array of non-empty strings`)
  }
  if (!always && paths.length === 0) {
    throw new Error(`scope "${id}" is neither always-on nor bound to any path`)
  }
  return {
    id,
    dir: expandPath(raw.dir ?? '.', root),
    always,
    paths: paths.map((p) => expandPath(p, root)),
  }
}

/** 校验并补全配置；路径全部转成绝对路径。 */
export function normalizeConfig(raw = {}) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('plugin config must be an object')
  }
  const merged = { ...DEFAULT_CONFIG, ...raw }
  const root = expandPath(merged.root, process.cwd())

  const scopes = merged.scopes
  if (!Array.isArray(scopes) || scopes.length === 0) throw new Error('scopes must be a non-empty array')
  const normalized = scopes.map((scope, i) => normalizeScope(scope, i, root))
  const seen = new Set()
  for (const scope of normalized) {
    if (seen.has(scope.id)) throw new Error(`duplicate scope id "${scope.id}"`)
    seen.add(scope.id)
  }

  const budgetChars = merged.budgetChars
  if (!Number.isInteger(budgetChars) || budgetChars < 500) {
    throw new Error('budgetChars must be an integer >= 500')
  }

  const projects = merged.projects ?? {}
  if (typeof projects !== 'object' || Array.isArray(projects)) throw new Error('projects must be an object')

  const denyPatterns = merged.denyPatterns ?? []
  if (!Array.isArray(denyPatterns)) throw new Error('denyPatterns must be an array of regular expressions')

  return {
    root,
    profile: expandPath(merged.profile, root),
    scopes: normalized,
    budgetChars,
    autoCommit: merged.autoCommit === true,
    readOnly: merged.readOnly === true,
    denyPatterns: denyPatterns.map((source) => {
      try {
        return new RegExp(source, 'i')
      } catch (error) {
        throw new Error(`denyPatterns contains an invalid regular expression ${JSON.stringify(source)}: ${error.message}`)
      }
    }),
    projects: { ...projects },
  }
}
