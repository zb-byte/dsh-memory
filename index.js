/**
 * dsh-memory：本地 Markdown 记忆的 Host 插件。
 *
 * 做三件事：
 * 1. 每次组装系统提示时，按当前会话目录注入画像和索引（有字符预算）。
 * 2. 注册 memory_context / memory_search / memory_write / memory_forget 四个工具。
 * 3. 写和删都在同一份 Markdown 上做，索引增量维护，不重写整份文件。
 */
import { normalizeConfig } from './src/config.js'
import { buildDigest } from './src/digest.js'
import { scopeOf } from './src/runtime.js'
import { registerTools } from './src/tools.js'
import { registerMemoryApi } from './src/api.js'

/** Cordis 插件名，Loader 诊断里会显示。 */
export const name = 'dsh-memory'

/** 依赖的宿主服务。 */
export const inject = ['tools', 'systemPrompt']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} rawConfig 见 src/config.js 的 DEFAULT_CONFIG
 */
export function apply(ctx, rawConfig = {}) {
  const config = normalizeConfig(rawConfig)

  ctx.systemPrompt.section({
    name: 'memory:durable',
    order: 700,
    interpolate: false,
    text: ({ agent, session }) => {
      if (agent === undefined && session === undefined) return ''
      const resolved = scopeOf(ctx, config, agent, session)
      return buildDigest({ config, cwd: resolved.cwd, resolved })
    },
  })

  registerTools(ctx, config)
  registerMemoryApi(ctx, config)
}
