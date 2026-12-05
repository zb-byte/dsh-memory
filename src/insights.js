/**
 * 记忆库的概览统计：给视图用的 KPI、活动、类型分布和健康检查。
 * 只读；一次调用读一遍全部条目，客户端不再逐条请求。
 */
import { basename, join } from 'node:path'
import { listEntries, listProjects } from './catalog.js'
import { layout, readText } from './store.js'

const DAY = 24 * 60 * 60 * 1000
const TYPES = ['user', 'feedback', 'project', 'reference']
const OVERSIZED = 15 * 1024

function dayKey(ms) {
  const date = new Date(ms)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function startOfDay(ms) {
  const date = new Date(ms)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function createdMs(entry) {
  if (entry.created === '') return entry.updated
  const parsed = Date.parse(`${entry.created}T00:00:00`)
  return Number.isNaN(parsed) ? entry.updated : parsed
}

/** 索引里有没有这一条。 */
function indexContains(scope, entry, cache) {
  const key = entry.project === null ? `${scope.id}:root` : `${scope.id}:${entry.project}`
  if (!cache.has(key)) {
    const file = entry.project === null
      ? layout(scope).index
      : join(layout(scope).projects, entry.project, 'MEMORY.md')
    cache.set(key, readText(file))
  }
  const marker = entry.project === null ? `](${entry.file})` : `](${basename(entry.file)})`
  return cache.get(key).includes(marker)
}

/**
 * @param {object[]} scopes normalizeConfig 的 scopes
 * @param {string} root 记忆库根目录
 * @param {number} now 当前时间，测试可注入
 */
export function overview(scopes, root, now = Date.now()) {
  const entries = []
  for (const scope of scopes) {
    for (const entry of listEntries(scope)) entries.push({ ...entry, scope: scope.id })
    for (const project of listProjects(scope)) {
      for (const entry of listEntries(scope, project.key)) {
        entries.push({ ...entry, scope: scope.id, project: project.key })
      }
    }
  }

  const byType = Object.fromEntries(TYPES.map((type) => [type, 0]))
  for (const entry of entries) {
    const type = TYPES.includes(entry.type) ? entry.type : 'reference'
    byType[type] += 1
  }

  const start = startOfDay(now)
  const sevenDaysAgo = start - 6 * DAY
  const thirtyDaysAgo = start - 29 * DAY
  const added7 = entries.filter((entry) => createdMs(entry) >= sevenDaysAgo).length
  const added30 = entries.filter((entry) => createdMs(entry) >= thirtyDaysAgo).length
  const updated7 = entries.filter((entry) => entry.updated >= sevenDaysAgo).length

  const activity = []
  const counts = new Map()
  for (const entry of entries) counts.set(dayKey(entry.updated), (counts.get(dayKey(entry.updated)) ?? 0) + 1)
  for (let offset = 55; offset >= 0; offset -= 1) {
    const date = dayKey(start - offset * DAY)
    activity.push({ date, count: counts.get(date) ?? 0 })
  }

  const byScope = scopes.map((scope) => {
    const own = entries.filter((entry) => entry.scope === scope.id)
    const typeCounts = Object.fromEntries(TYPES.map((type) => [type, 0]))
    const scopeDays = new Map()
    for (const entry of own) {
      typeCounts[TYPES.includes(entry.type) ? entry.type : 'reference'] += 1
      const key = dayKey(entry.updated)
      scopeDays.set(key, (scopeDays.get(key) ?? 0) + 1)
    }
    const scopeActivity = []
    for (let offset = 13; offset >= 0; offset -= 1) {
      const date = dayKey(start - offset * DAY)
      scopeActivity.push({ date, count: scopeDays.get(date) ?? 0 })
    }
    return {
      id: scope.id,
      always: scope.always,
      paths: scope.paths,
      entries: own.length,
      projects: new Set(own.filter((entry) => entry.project !== null).map((entry) => entry.project)).size,
      bytes: own.reduce((sum, entry) => sum + entry.bytes, 0),
      updated: own.reduce((max, entry) => Math.max(max, entry.updated), 0),
      byType: typeCounts,
      activity: scopeActivity,
    }
  })

  const projectMap = new Map()
  for (const entry of entries) {
    if (entry.project === null) continue
    const key = `${entry.scope}:${entry.project}`
    const current = projectMap.get(key) ?? { scope: entry.scope, key: entry.project, count: 0, updated: 0 }
    current.count += 1
    current.updated = Math.max(current.updated, entry.updated)
    projectMap.set(key, current)
  }
  const projects = [...projectMap.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))

  const recent = [...entries].sort((a, b) => b.updated - a.updated).slice(0, 20)

  const cache = new Map()
  let staleIndexes = 0
  for (const scope of scopes) {
    for (const entry of entries.filter((item) => item.scope === scope.id)) {
      if (!indexContains(scope, entry, cache)) staleIndexes += 1
    }
  }

  const nameCounts = new Map()
  for (const entry of entries) nameCounts.set(entry.name, (nameCounts.get(entry.name) ?? 0) + 1)
  const duplicateNames = [...nameCounts.values()].filter((count) => count > 1).length

  return {
    root,
    generatedAt: now,
    total: {
      entries: entries.length,
      projects: projects.length,
      scopes: scopes.length,
      bytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
      added7,
      added30,
      updated7,
    },
    byType,
    byScope,
    projects,
    activity,
    recent,
    health: {
      staleIndexes,
      missingDescriptions: entries.filter((entry) => entry.description.trim() === '').length,
      oversized: entries.filter((entry) => entry.bytes > OVERSIZED).length,
      duplicateNames,
    },
    entries,
  }
}
