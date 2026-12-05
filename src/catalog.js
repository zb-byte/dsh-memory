/**
 * 只读目录：把 scope 里的条目和项目整理成 UI 能直接用的形状。
 * 与 store 的区别：store 负责写和索引，这里只负责列和读。
 */
import { existsSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { parseFrontmatter, summarize } from './frontmatter.js'
import { layout, readText } from './store.js'

const INDEX = 'MEMORY.md'

function markdownFiles(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== INDEX && !name.startsWith('.'))
    .sort((a, b) => a.localeCompare(b))
}

function entryOf(scope, file, project) {
  const stat = statSync(file)
  const text = readText(file)
  const { data, body } = parseFrontmatter(text)
  return {
    name: data.name ?? file.slice(file.lastIndexOf('/') + 1, -3),
    description: typeof data.description === 'string' ? data.description : summarize(body),
    file: relative(scope.dir, file).split('\\').join('/'),
    project: project ?? null,
    type: data.type ?? data.metadata?.type ?? 'reference',
    created: typeof data.created === 'string' ? data.created : '',
    updated: stat.mtimeMs,
    bytes: stat.size,
  }
}

/** 某个 scope 的通用条目；project 省略时返回 memories/ 下的。 */
export function listEntries(scope, project) {
  const dir = project === undefined ? layout(scope).memories : join(layout(scope).projects, project)
  return markdownFiles(dir)
    .map((name) => entryOf(scope, join(dir, name), project))
    .sort((a, b) => b.updated - a.updated)
}

/** scope 下所有项目，带条目数。 */
export function listProjects(scope) {
  const base = layout(scope).projects
  if (!existsSync(base)) return []
  return readdirSync(base)
    .filter((name) => !name.startsWith('_') && !name.startsWith('.') && statSync(join(base, name)).isDirectory())
    .sort((a, b) => a.localeCompare(b))
    .map((key) => {
      const files = markdownFiles(join(base, key))
      let updated = 0
      let bytes = 0
      for (const name of files) {
        const stat = statSync(join(base, key, name))
        updated = Math.max(updated, stat.mtimeMs)
        bytes += stat.size
      }
      return { key, count: files.length, updated, bytes }
    })
}

/** 把配置里的所有 scope 展开成 UI 需要的目录结构。 */
export function catalog(scopes) {
  return scopes.map((scope) => ({
    id: scope.id,
    always: scope.always,
    paths: scope.paths,
    entries: listEntries(scope),
    projects: listProjects(scope),
  }))
}

/** 所有条目的文件路径（通用 + 全部项目）。 */
function allFiles(scope) {
  const paths = layout(scope)
  const files = markdownFiles(paths.memories).map((name) => join(paths.memories, name))
  for (const project of listProjects(scope)) {
    const dir = join(paths.projects, project.key)
    for (const name of markdownFiles(dir)) files.push(join(dir, name))
  }
  return files
}

/** 全库搜索；每个文件最多 3 行，最多 100 个文件。 */
export function searchAll(scopes, pattern, limit = 100) {
  let regex
  try {
    regex = new RegExp(pattern, 'i')
  } catch (error) {
    throw new Error(`invalid search pattern: ${error.message}`)
  }
  const results = []
  for (const scope of scopes) {
    for (const file of allFiles(scope)) {
      const matches = []
      readText(file)
        .split('\n')
        .forEach((line, i) => {
          if (matches.length < 3 && regex.test(line)) matches.push({ line: i + 1, text: line.trim() })
        })
      if (matches.length > 0) {
        results.push({ scope: scope.id, file: relative(scope.dir, file).split('\\').join('/'), matches })
        if (results.length >= limit) return results
      }
    }
  }
  return results
}

/** 读一个条目；只允许读 scope 目录里的 .md。 */
export function readEntry(scope, rel) {
  let root
  try {
    root = realpathSync(resolve(scope.dir))
  } catch {
    throw new Error('memory file not found')
  }
  const lexical = resolve(root, rel)
  if (!lexical.startsWith(`${root}${sep}`) || !lexical.endsWith('.md')) {
    throw new Error('invalid memory file')
  }
  let file
  try {
    file = realpathSync(lexical)
  } catch {
    throw new Error('memory file not found')
  }
  if (!file.startsWith(`${root}${sep}`)) {
    throw new Error('invalid memory file')
  }
  return readText(file)
}
