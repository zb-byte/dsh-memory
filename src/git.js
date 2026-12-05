/**
 * 可选的 git 提交：只提交本次动到的文件（记忆 + 索引），永不推送。
 * 找不到仓库、没有差异或 git 不可用时静默跳过，不影响写入本身。
 */
import { existsSync } from 'node:fs'
import { dirname, isAbsolute, join, relative } from 'node:path'
import { execFileSync } from 'node:child_process'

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

/**
 * @param {string[]} files 本次写入或删除涉及的文件
 * @param {string} message 提交信息
 * @param {boolean} enabled 配置里的 autoCommit
 * @returns {boolean} 是否真的产生了提交
 */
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
