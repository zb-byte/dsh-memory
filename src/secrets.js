/**
 * 写库前的敏感内容扫描。
 *
 * 覆盖：私钥、常见 token 格式、`KEY=value` 形式的密码/token（含下划线后缀和中文键名）、
 * 身份证号、Luhn 校验通过且号段像银行卡的长数字。
 * 只认变量名和占位符的写法放行：`${NAME}`、`$NAME`、`{{...}}`、`<...>`、env. / process.env。
 */

const SECRET_FORMATS = [
  ['私钥', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['sk- 开头的密钥', /\bsk-[A-Za-z0-9_-]{20,}/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})/],
  ['GitLab token', /\bglpat-[A-Za-z0-9_-]{20,}/],
  ['npm token', /\bnpm_[A-Za-z0-9]{30,}/],
  ['AWS Access Key', /\bAKIA[0-9A-Z]{16}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ['JWT', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/],
  ['URL 里的账号密码', /\/\/[^/\s:@]+:[^/\s@]{4,}@/],
]

// 键名侧不要求词边界：_TOKEN、API_KEY、密码、口令都要命中。
const SECRET_KV = new RegExp(
  String.raw`(password|passwd|pwd|secret|token|api[_-]?key|access[_-]?key|app[_-]?secret|private[_-]?key|auth[_-]?token|credential|密码|口令|令牌)\s*[:=：]\s*['"\x60]?([^\s'"\x60]{8,})`,
  'gi',
)

const ID_CARD = /(?<![\dA-Za-z])[1-9]\d{5}(?:18|19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?![\dA-Za-z])/
const CARD_CANDIDATE = /(?<![\w.])\d{16,19}(?![\w.])/
const ACCOUNT_FIELD = /(?:账号|账户|卡号|account[_-]?no|card[_-]?no)\s*[:：=]\s*([A-Za-z0-9]{8,})/i

const PLACEHOLDER_WORDS = new Set([
  'password', 'passwd', 'secret', 'token', 'api_key', 'apikey', 'none', 'null', 'true', 'false',
  'redacted', 'masked', 'changeme', 'change_me', 'not_set', 'notset', 'username', 'bearer',
])

function isPlaceholder(value) {
  const lower = value.toLowerCase()
  if (PLACEHOLDER_WORDS.has(lower)) return true
  if (/^(\$\{|\$[A-Za-z_]|\{\{|<|env\.|process\.env|os\.environ|\*+|x{4,}|\.\.\.)/i.test(value)) return true
  if (/^[a-z][a-z_-]*$/.test(value)) return true // 纯小写字母，多半是变量名或说明
  if (/^[A-Z][A-Z0-9_]{3,}$/.test(value)) return true // 环境变量名
  return false
}

function luhn(digits) {
  let total = 0
  for (let i = 0; i < digits.length; i += 1) {
    let n = digits.charCodeAt(digits.length - 1 - i) - 48
    if (i % 2 === 1) {
      n *= 2
      if (n > 9) n -= 9
    }
    total += n
  }
  return total % 10 === 0
}

function looksLikeCard(digits) {
  return luhn(digits) && /^(?:62|4\d|5[1-5]|3[47]|35)/.test(digits)
}

/** 逐行扫描；返回 `{line, kind, sample}`，sample 已经打码。 */
export function scanText(text, options = {}) {
  const allowMarker = options.allowMarker ?? 'memory-allow'
  const extra = options.denyPatterns ?? []
  const hits = []
  const lines = String(text ?? '').split('\n')
  lines.forEach((line, index) => {
    if (line.includes(allowMarker)) return
    for (const [kind, pattern] of SECRET_FORMATS) {
      if (pattern.test(line)) hits.push({ line: index + 1, kind, sample: mask(line) })
    }
    SECRET_KV.lastIndex = 0
    let match
    while ((match = SECRET_KV.exec(line)) !== null) {
      if (!isPlaceholder(match[2])) {
        hits.push({ line: index + 1, kind: `密码或密钥字段 ${match[1]}`, sample: mask(line) })
      }
    }
    const id = ID_CARD.exec(line)
    if (id !== null) hits.push({ line: index + 1, kind: '身份证号', sample: '*****' })
    const account = ACCOUNT_FIELD.exec(line)
    if (account !== null && !isPlaceholder(account[1])) hits.push({ line: index + 1, kind: '账号字段', sample: mask(line) })
    const card = CARD_CANDIDATE.exec(line.replace(/[ -]/g, ''))
    if (card !== null && looksLikeCard(card[0])) hits.push({ line: index + 1, kind: '银行卡号', sample: '*****' })
    for (const pattern of extra) {
      if (pattern.test(line)) hits.push({ line: index + 1, kind: '自定义规则', sample: mask(line) })
    }
  })
  return hits
}

function mask(line) {
  const trimmed = line.trim()
  return trimmed.length > 120 ? `${trimmed.slice(0, 117)}...` : trimmed
}

/** 给工具返回值用的一行人话。 */
export function describeHits(hits) {
  return hits.map((hit) => `第 ${hit.line} 行：${hit.kind}（${hit.sample}）`).join('；')
}
