/**
 * Markdown 记忆库的读写。
 *
 * 目录约定（每个 scope 一份）：
 *   MEMORY.md
 *   memories/<名字>.md
 *   projects/<项目>/<名字>.md
 *   projects/<项目>/MEMORY.md
 *
 * 索引只做增量维护：写一条补一行，删一条去掉一行，不重写整份索引，
 * 避免抹掉已有的描述、顺序和手改内容。
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative } from 'node:path'
import { execFileSync } from 'node:child_process'
import { parseFrontmatter, stringifyFrontmatter, summarize } from './frontmatter.js'
import { describeHits, scanText } from './secrets.js'

const INDEX = 'MEMORY.md'
const PROJECT_NAME = /^[\p{L}\p{N}._-]+$/u

export function readText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return ''
    throw error
  }
}

function ensureDir(dir) {
  mkdirSync(dir, { recursive: true })
}

function listMarkdown(dir) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && name !== INDEX && !name.startsWith('.'))
    .sort((a, b) => a.localeCompare(b))
}

function assertProject(project) {
  if (project !== undefined && (typeof project !== 'string' || !PROJECT_NAME.test(project))) {
    throw new Error(`invalid project name ${JSON.stringify(project)}`)
  }
}

/** scope 目录下的三块路径。 */
export function layout(scope) {
  return {
    root: scope.dir,
    index: join(scope.dir, INDEX),
    memories: join(scope.dir, 'memories'),
    projects: join(scope.dir, 'projects'),
  }
}

function relPath(scope, file) {
  return relative(scope.dir, file).split('\\').join('/')
}

/** 写一条记忆的目标文件路径。 */
export function targetFile(scope, project, slug) {
  const paths = layout(scope)
  return project === undefined
    ? join(paths.memories, `${slug}.md`)
    : join(paths.projects, project, `${slug}.md`)
}

function writeIndex(file, lines) {
  writeFileSync(file, `${lines.join('\n').replace(/\n+$/, '')}\n`, 'utf8')
}

function splitIndex(scope) {
  const file = layout(scope).index
  const text = readText(file)
  const lines = (text === '' ? '# 索引\n' : text).split('\n')
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop()
  return { file, lines }
}

/* ------------------------------------------------------------------ 索引 */

/** 通用区：追加或替换一条 `- [名字](memories/x.md) — 描述`。 */
function upsertGeneralLine(scope, line, marker) {
  ensureDir(scope.dir)
  const { file, lines } = splitIndex(scope)
  const hit = lines.findIndex((item) => item.includes(marker))
  if (hit >= 0) {
    lines[hit] = line
    writeIndex(file, lines)
    return
  }
  const section = lines.findIndex((item) => item.trim() === '## 项目')
  const headEnd = section < 0 ? lines.length : section
  let last = -1
  for (let i = 0; i < headEnd; i += 1) if (/^- \[/.test(lines[i])) last = i
  let insertAt
  if (last >= 0) insertAt = last + 1
  else if (lines[0]?.startsWith('#')) insertAt = lines[1]?.trim() === '' ? 2 : 1
  else insertAt = 0
  lines.splice(insertAt, 0, line)
  writeIndex(file, lines)
}

/** 项目索引：projects/<项目>/MEMORY.md。 */
function upsertProjectLine(scope, project, line, marker) {
  const file = join(layout(scope).projects, project, INDEX)
  ensureDir(dirname(file))
  const lines = (readText(file) === '' ? '# 索引\n' : readText(file)).split('\n')
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') lines.pop()
  const hit = lines.findIndex((item) => item.includes(marker))
  if (hit >= 0) lines[hit] = line
  else lines.push(line)
  writeIndex(file, lines)
}

function countProjectEntries(scope, project) {
  return listMarkdown(join(layout(scope).projects, project)).length
}

/** 根索引的「## 项目」一节：项目行 + 条数。 */
function upsertProjectCount(scope, project) {
  ensureDir(scope.dir)
  const { file, lines } = splitIndex(scope)
  const marker = `](projects/${project}/MEMORY.md)`
  const line = `- [${project}](projects/${project}/MEMORY.md) — ${countProjectEntries(scope, project)} 条`
  const hit = lines.findIndex((item) => item.includes(marker))
  if (hit >= 0) {
    lines[hit] = line
    writeIndex(file, lines)
    return
  }
  let section = lines.findIndex((item) => item.trim() === '## 项目')
  if (section < 0) {
    lines.push('', '## 项目')
    section = lines.length - 1
  }
  let insertAt = section + 1
  while (insertAt < lines.length && (/^- \[/.test(lines[insertAt]) || lines[insertAt].trim() === '')) insertAt += 1
  lines.splice(insertAt, 0, line)
  writeIndex(file, lines)
}

/** 从正确的索引里去掉某个文件的条目。 */
function removeIndexLine(scope, file) {
  const rel = relPath(scope, file)
  const inProject = /^projects\/([^/]+)\//.exec(rel)
  const indexFile = inProject === null
    ? layout(scope).index
    : join(layout(scope).projects, inProject[1], INDEX)
  if (!existsSync(indexFile)) return
  const marker = inProject === null ? `](memories/${basename(file)})` : `](${basename(file)})`
  const lines = readText(indexFile).split('\n').filter((line) => !(line.startsWith('- [') && line.includes(marker)))
  writeIndex(indexFile, lines)
}

/* ------------------------------------------------------------------ 写入 */

function slugify(name) {
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}._-]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function uniqueSlug(scope, project, slug) {
  let candidate = slug
  let n = 2
  while (existsSync(targetFile(scope, project, candidate))) {
    candidate = `${slug}-${n}`
    n += 1
  }
  return candidate
}

/**
 * 写入一条记忆。
 * @param {object} scope normalizeConfig 里的 scope
 * @param {string|undefined} project 项目名；undefined 表示写通用区
 * @param {{content: string, name?: string, description?: string, type?: string, confidence?: string, validUntil?: string}} input
 * @param {{denyPatterns?: RegExp[]}} options
 */
export function writeMemory(scope, project, input, options = {}) {
  assertProject(project)
  const content = String(input.content ?? '').trim()
  if (content === '') throw new Error('content must not be empty')

  const hits = scanText(`${input.description ?? ''}\n${content}`, { denyPatterns: options.denyPatterns ?? [] })
  if (hits.length > 0) {
    throw new Error(`拒绝写入：内容里疑似有密钥或敏感信息。${describeHits(hits)}。请只写环境变量名，或在该行加 memory-allow 明确豁免。`)
  }

  const type = input.type ?? 'reference'
  if (!['user', 'feedback', 'project', 'reference'].includes(type)) {
    throw new Error('type must be one of user, feedback, project, reference')
  }

  const named = typeof input.name === 'string' && input.name.trim() !== ''
  const base = named ? slugify(input.name) : `m-${dateStamp()}-${randomSuffix()}`
  if (base === '') throw new Error('name contains no usable characters')
  const updating = named && existsSync(targetFile(scope, project, base))
  const slug = updating ? base : uniqueSlug(scope, project, base)
  const file = targetFile(scope, project, slug)
  const previous = updating ? parseFrontmatter(readText(file)).data : {}

  const description = String(input.description ?? previous.description ?? summarize(content) ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160) || slug
  const data = {
    name: slug,
    description,
    type,
    created: previous.created ?? today(),
    source: 'dsh',
    confidence: input.confidence ?? previous.confidence ?? 'observed',
    valid_until: input.validUntil ?? previous.valid_until,
  }

  ensureDir(dirname(file))
  writeFileSync(file, stringifyFrontmatter(data, content), 'utf8')

  const touched = [file]
  if (project === undefined) {
    upsertGeneralLine(scope, `- [${slug}](memories/${slug}.md) — ${description}`, `](memories/${slug}.md)`)
    touched.push(layout(scope).index)
  } else {
    upsertProjectLine(scope, project, `- [${slug}](${slug}.md) — ${description}`, `](${slug}.md)`)
    upsertProjectCount(scope, project)
    touched.push(join(layout(scope).projects, project, INDEX), layout(scope).index)
  }
  return { file, updating, touched }
}

/* ------------------------------------------------------------------ 读取 */

export function readMemory(file) {
  const { data, body } = parseFrontmatter(readText(file))
  return { ...data, body }
}

/** 只搜通用区和当前项目；命中行最多 5 行/文件。 */
export function searchMemory(scopes, project, pattern, limit = 20) {
  let regex
  try {
    regex = new RegExp(pattern, 'i')
  } catch (error) {
    throw new Error(`invalid search pattern: ${error.message}`)
  }
  const results = []
  for (const scope of scopes) {
    const paths = layout(scope)
    const dirs = [paths.memories]
    if (project !== undefined) dirs.push(join(paths.projects, project))
    for (const dir of dirs) {
      for (const name of listMarkdown(dir)) {
        const file = join(dir, name)
        const lines = readText(file).split('\n')
        const matches = []
        lines.forEach((line, i) => {
          if (matches.length < 5 && regex.test(line)) matches.push({ line: i + 1, text: line.trim() })
        })
        if (matches.length > 0) results.push({ scope: scope.id, file, matches })
        if (results.length >= limit) return results
      }
    }
  }
  return results
}

/** 字面量查找（忽略大小写），用于 forget。 */
export function findMatches(scopes, project, keyword) {
  const needle = String(keyword).toLowerCase()
  const found = []
  for (const scope of scopes) {
    const paths = layout(scope)
    const dirs = [paths.memories]
    if (project !== undefined) dirs.push(join(paths.projects, project))
    for (const dir of dirs) {
      for (const name of listMarkdown(dir)) {
        const file = join(dir, name)
        const lines = readText(file).split('\n')
        const hits = lines.map((line, i) => (line.toLowerCase().includes(needle) ? i + 1 : 0)).filter((n) => n > 0)
        if (hits.length > 0) found.push({ file, lines: hits })
      }
    }
  }
  return found
}

/** 删除给定文件并同步索引；返回真正删掉的文件。 */
export function deleteFiles(scopes, files) {
  const removed = []
  const touched = []
  for (const file of files) {
    if (!existsSync(file)) continue
    const scope = scopes.find((item) => {
      const rel = relative(item.dir, file)
      return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
    })
    if (scope === undefined) continue
    unlinkSync(file)
    removeIndexLine(scope, file)
    removed.push(file)
    const rel = relPath(scope, file)
    touched.push(layout(scope).index)
    const match = /^projects\/([^/]+)\//.exec(rel)
    if (match !== null) {
      upsertProjectCount(scope, match[1])
      touched.push(join(layout(scope).projects, match[1], INDEX))
    }
  }
  return { removed, touched }
}

export function readIndex(scope) {
  return readText(layout(scope).index)
}

/** 索引的修改时间，供系统提示缓存使用。 */
export function indexMtime(scope) {
  try {
    return statSync(layout(scope).index).mtimeMs
  } catch {
    return 0
  }
}

/* ------------------------------------------------------------------ git */

function gitRoot(dir) {
  let current = dir
  for (let i = 0; i < 30; i += 1) {
    if (existsSync(join(current, '.git'))) return current
    const parent = dirname(current)
    if (parent === current) return undefined
    current = parent
  }
  return undefined
}

/** 只提交本次动到的文件（记忆 + 索引），不推送。返回是否真的产生了提交。 */
export function commitFiles(files, message, enabled) {
  if (!enabled || files.length === 0) return false
  const root = gitRoot(dirname(files[0]))
  if (root === undefined) return false
  const inside = files.filter((file) => {
    const rel = relative(root, file)
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
  })
  if (inside.length === 0) return false
  try {
    execFileSync('git', ['add', '--', ...inside], { cwd: root, stdio: 'ignore' })
    execFileSync('git', ['diff', '--cached', '--quiet'], { cwd: root, stdio: 'ignore' })
    return false // 没有差异
  } catch (error) {
    if (error.status !== 1) return false
  }
  try {
    execFileSync('git', ['commit', '-q', '-m', message], { cwd: root, stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ 小工具 */

function today() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function dateStamp() {
  return today().replace(/-/g, '')
}

function randomSuffix() {
  return Math.random().toString(16).slice(2, 8).padEnd(6, '0')
}
