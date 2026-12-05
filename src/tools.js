/**
 * 四个模型可见的工具：看范围、搜、写、忘。
 * 名字统一用 memory_ 前缀，避免和宿主或其他插件的工具撞名。
 */
import { basename } from 'node:path'
import { bound, projectIndexScope, scopeOf } from './runtime.js'
import { CONTEXT_RESULT_CHARS, SEARCH_RESULT_CHARS } from './limits.js'
import { commitFiles } from './git.js'
import { deleteFiles, findMatches, indexBody, searchMemory, writeMemory } from './store.js'

const TEXT_OUTPUT = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: String(value) }],
}

function describeScope(resolved) {
  const names = resolved.active.map((scope) => scope.id)
  const lines = [`Session directory: ${resolved.cwd ?? '(unknown)'}`, `Visible scopes: ${names.join(', ') || '(none)'}`]
  if (resolved.primary !== undefined) lines.push(`Primary scope: ${resolved.primary.id}`)
  if (resolved.primary !== undefined && resolved.project !== undefined) lines.push(`Project: ${resolved.project}`)
  return lines.join('\n')
}

function executeContext(_args, exec, ctx, config) {
  const resolved = scopeOf(ctx, config, exec.agent)
  if (resolved.active.length === 0) {
    return 'No memory scope is visible for this directory. Configure scopes in the plugin config to enable memory.'
  }
  const chunks = [describeScope(resolved)]
  for (const scope of resolved.active) {
    const body = indexBody(scope)
    if (body !== '') chunks.push(`## Index: ${scope.id}\n${body}`)
  }
  const projectScope = projectIndexScope(resolved)
  if (projectScope !== undefined) {
    const body = indexBody(projectScope)
    if (body !== '') chunks.push(`## Project index: ${projectScope.id}\n${body}`)
  }
  return bound(chunks.join('\n\n'), CONTEXT_RESULT_CHARS)
}

function executeSearch(args, exec, ctx, config) {
  const query = String(args.query ?? '').trim()
  if (query === '') throw new Error('query must not be empty')
  const resolved = scopeOf(ctx, config, exec.agent)
  if (resolved.active.length === 0) return 'No memory scope is visible for this directory.'
  const limit = Number.isInteger(args.limit) ? Math.min(Math.max(args.limit, 1), 50) : 20
  const results = searchMemory(resolved.active, resolved.project, query, limit)
  if (results.length === 0) {
    return `No memory matched ${JSON.stringify(query)} in ${resolved.active.map((scope) => scope.id).join(', ')}.`
  }
  const lines = []
  for (const result of results) {
    for (const match of result.matches) {
      lines.push(`[${result.scope}] ${result.file}:${match.line} — ${match.text}`)
    }
  }
  return bound(lines.join('\n'), SEARCH_RESULT_CHARS)
}

function executeWrite(args, exec, ctx, config) {
  if (config.readOnly) throw new Error('This memory store is read-only (config.readOnly = true).')
  const resolved = scopeOf(ctx, config, exec.agent)
  if (resolved.primary === undefined) {
    throw new Error('No memory scope is active for this directory. Set scopes[].always or scopes[].paths in the plugin config.')
  }
  const project = args.common === true ? undefined : (args.project ?? resolved.project)
  const { file, updating, touched } = writeMemory(resolved.primary, project, args, { denyPatterns: config.denyPatterns })
  const where = `${resolved.primary.id}/${project ?? 'common'}`
  const committed = commitFiles(touched, `mem(${where}): ${basename(file)} [tool: dsh]`, config.autoCommit)
  return `${updating ? 'Updated' : 'Saved'} ${file} (${where})${committed ? ' and committed' : ''}.`
}

function executeForget(args, exec, ctx, config) {
  if (config.readOnly) throw new Error('This memory store is read-only (config.readOnly = true).')
  const query = String(args.query ?? '').trim()
  if (query === '') throw new Error('query must not be empty')
  const resolved = scopeOf(ctx, config, exec.agent)
  if (resolved.active.length === 0) return 'No memory scope is visible for this directory.'
  const matches = findMatches(resolved.active, resolved.project, query)
  if (matches.length === 0) return `No memory contains ${JSON.stringify(query)}.`
  if (args.confirm !== true) {
    const list = matches.map((item) => `${item.file} (line ${item.lines.join(', ')})`).join('\n')
    return bound(`Found ${matches.length} file(s) containing ${JSON.stringify(query)}:\n${list}\n\nNothing was deleted. Call memory_forget again with confirm: true to delete these files.`, SEARCH_RESULT_CHARS)
  }
  const { removed, touched } = deleteFiles(resolved.active, matches.map((item) => item.file))
  commitFiles(touched, 'mem: forget [tool: dsh]', config.autoCommit)
  return bound(`Deleted ${removed.length} file(s):\n${removed.join('\n')}`, SEARCH_RESULT_CHARS)
}

/** 把四个工具注册到当前上下文。 */
export function registerTools(ctx, config) {
  ctx.tools.register({
    name: 'memory_context',
    description: 'Show which memory scopes are active for this session directory, the current project, and the memory indexes.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: TEXT_OUTPUT,
    execute: (args, exec) => executeContext(args, exec, ctx, config),
  })

  ctx.tools.register({
    name: 'memory_search',
    description: 'Search the durable memory store for earlier decisions, preferences, and pitfalls. Returns matching files with line numbers and matching lines.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Literal text or a regular expression to match against memory files.' },
        limit: { type: 'integer', description: 'Maximum matching files to return, 1-50. Defaults to 20.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    output: TEXT_OUTPUT,
    execute: (args, exec) => executeSearch(args, exec, ctx, config),
  })

  ctx.tools.register({
    name: 'memory_write',
    description: 'Save one durable fact, preference, decision, or pitfall to the memory store. Do not store secrets; record only environment variable names.',
    parameters: {
      type: 'object',
      properties: {
        content: { type: 'string', description: 'Markdown body of the memory. Write one fact per file.' },
        name: { type: 'string', description: 'Stable file name. Reusing an existing name updates that memory instead of creating a new one.' },
        description: { type: 'string', description: 'One-line summary used by the index. Defaults to the first sentence of content.' },
        type: { type: 'string', enum: ['user', 'feedback', 'project', 'reference'], description: 'Memory kind. Defaults to reference.' },
        confidence: { type: 'string', enum: ['observed', 'confirmed'], description: 'Whether the user stated this explicitly. Defaults to observed.' },
        project: { type: 'string', description: 'Project key to write under. Defaults to the current directory name.' },
        common: { type: 'boolean', description: 'Write to the scope\u2019s shared memories instead of a project. Defaults to false.' },
      },
      required: ['content'],
      additionalProperties: false,
    },
    output: TEXT_OUTPUT,
    execute: (args, exec) => executeWrite(args, exec, ctx, config),
  })

  ctx.tools.register({
    name: 'memory_forget',
    description: 'Find memories containing a literal keyword and delete the matching files after confirmation. Use for facts that are wrong or should no longer be remembered.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Literal keyword to find in memory files (case-insensitive).' },
        confirm: { type: 'boolean', description: 'Set to true to actually delete. Omitted or false only lists matches.' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    output: TEXT_OUTPUT,
    execute: (args, exec) => executeForget(args, exec, ctx, config),
  })
}
