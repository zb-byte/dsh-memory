# Memory（dsh-memory）

DeepSeek Harness 的本地 Markdown 记忆插件。每次组装提示时按当前目录注入画像和索引，模型用四个工具读写。

## 为什么

- **跨会话**：聊过的事实、偏好、踩过的坑落成文件，下个会话直接搜得到。
- **按目录隔离**：个人目录和工作目录各用一份记忆，互相看不见。
- **纯 Markdown**：编辑器、grep、别的 agent 都能读；git 可选。

## 安装

- 桌面版：**Plugins** → **Add plugin** → 选这个目录（或 npm 包名）。
- 新开一个会话，工具列表里应出现 `memory_context`、`memory_search`、`memory_write`、`memory_forget`。

## 配置

在 profile 的 `cordis.patch.yml` 里覆盖这一行：

```yaml
- id: dsh-memory
  config:
    root: ~/.dsh-memory
    profile: PROFILE.md
    scopes:
      - id: common
        dir: common
        always: true
      - id: work
        dir: work
        paths:
          - ~/code
    budgetChars: 6000
    autoCommit: false
```

| 键 | 默认 | 说明 |
|---|---|---|
| `root` | `~/.dsh-memory` | 相对路径的基准目录 |
| `profile` | `PROFILE.md` | 常驻画像，相对 `root` |
| `scopes` | 单 scope `memory` | 每项是一份独立记忆目录 |
| `budgetChars` | `6000` | 注入系统提示的字符上限，硬截断 |
| `autoCommit` | `false` | 在最近的 git 仓库里提交本次文件，不推送 |
| `readOnly` | `false` | 关掉写入和删除 |
| `denyPatterns` | `[]` | 额外正则，命中就拒绝写入 |
| `projects` | `{}` | 精确目录到项目名的覆盖 |

### scope

| 键 | 说明 |
|---|---|
| `id` | 小写标识，出现在工具输出里 |
| `dir` | 相对 `root` 或绝对路径 |
| `always` | 任何目录都可见（通常给 common） |
| `paths` | 目录前缀，命中才可见 |

解析规则：**最长前缀赢**。`personal` 嵌在 `work` 之下时，personal 目录里只剩 common + personal；都没命中就只剩 always 的 scope。

## 目录结构

```
MEMORY.md                 索引
memories/<名字>.md        通用条目
projects/<项目>/          项目条目
projects/<项目>/MEMORY.md 项目索引
```

一条记忆一个文件。写入时只往索引补一行，已有内容不改写。

## 工具

| 工具 | 作用 |
|---|---|
| `memory_context` | 当前 scope、项目名、索引 |
| `memory_search` | 搜可见 scope 和当前项目 |
| `memory_write` | 写一条；同名更新；含密钥拒绝 |
| `memory_forget` | 先列命中，`confirm: true` 才删 |

## 视图

安装后侧边栏多一个「记忆」图标，点开是主栏的记忆概览页：

- **顶部**：标题、库路径、4 个迷你 KPI（条目、项目、7 天新增、占用空间）、搜索和刷新。
- **记忆网络**：三个 scope 一列，scope 卡片按身份色高亮，下面用彩色曲线连到各项目节点；点 scope 或项目会联动筛选下方条目。
- **活动泳道**：每个 scope 一条泳道，横轴近 14 天，竖条高度表示当天被动过的条目数。
- **最近记忆**：按更新时间排序的紧凑列表，点开读原文。
- **健康**：索引缺条目、缺描述、超大条目、重名四条检查。
- **条目**：可按 scope 和类型筛选，点一行打开右侧抽屉读原文；顶部搜索框搜全部 scope 的内容，结果带文件、行号和命中行。
- **会话活动**：任意会话的「记忆活动」标签页。顶部是会话 id、实时状态和 4 个迷你 KPI；中间左侧按轮次分组的调用轨道，每次调用是一张带工具身份色、命中/文件/字符指标和截断徽标的卡片，点开是带「概览 / 入参 / 召回 / 原始返回」标签页的详情抽屉：查询链路、命中高亮、字符上限和截断状态；右侧是注入预算环、工具构成和召回摘要；下方是本会话写入的记忆卡片，点开读原文。

只读：没有编辑和删除，写入仍然走 `memory_write` 工具。`projects/_old` 下的归档条目不进入统计和列表。

页面数据来自 Host 注册的 `POST /api/dsh-memory/query`，和页面同源、走同一套浏览器鉴权，只接受 `overview`、`session`、`catalog`、`entries`、`read`、`search` 六个动作，只读 scope 目录里的 `.md`。

## 安全

- 写前扫私钥、常见 token、`KEY=value` 密码（含 `_TOKEN` 后缀和中文键名）、身份证、Luhn 通过的银行卡号。`${VAR}`、`$VAR`、`<...>` 放行；单行可用 `memory-allow` 豁免。
- 不加密、不同步远端、不删对话记录、不接管其他工具的记忆目录；git 提交只在本机。

## 限制

- 只支持 DeepSeek Harness，没有命令行入口。
- 纯文本存储，能读目录的人就能读记忆。
- `valid_until` 只记录，不参与过滤。
- 在编辑器里直接改文件不会触发提交。
- 假定同一时间只有当前会话在写；并发写入不做加锁。

## 许可证

MIT
