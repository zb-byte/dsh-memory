# Memory

把一份本地 Markdown 记忆接进 DeepSeek Harness：每个会话开始时按当前目录注入画像和索引，模型用四个工具读写，写入前自动拦密钥。

## 它解决什么

- **跨会话**：聊过的事实、偏好、踩过的坑落成文件，下一个会话直接能搜到，不靠模型记性。
- **按目录隔离**：同一台机器上，个人目录和工作目录可以各用一份记忆，互不可见。
- **不绑工具**：纯 Markdown + 可选 git，编辑器、grep、别的 agent 都能读。

## 安装

- 桌面版：**Plugins** → **Add plugin** → 选这个目录（或 npm 包名）。
- 装完后新开一个会话，工具列表里应出现 `memory_context`、`memory_search`、`memory_write`、`memory_forget`。

## 配置

在 profile 的 `cordis.patch.yml` 里覆盖本行配置：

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
| `scopes` | 单 scope `memory` | 每项是一份独立记忆目录，见下 |
| `budgetChars` | `6000` | 注入系统提示的字符上限，硬截断 |
| `autoCommit` | `false` | 写入/删除后在该目录所在 git 仓库提交，只 add 本次文件，不推送 |
| `readOnly` | `false` | 关掉写入和删除 |
| `denyPatterns` | `[]` | 额外的正则，命中就拒绝写入 |
| `projects` | `{}` | 精确目录到项目名的覆盖，默认取目录名 |

### scope

| 键 | 说明 |
|---|---|
| `id` | 小写字母开头，`[a-z0-9_-]`，出现在工具输出里 |
| `dir` | 相对 `root` 或绝对路径 |
| `always` | `true` 表示任何目录都可见（通常给 common） |
| `paths` | 目录前缀列表；不在这些路径下的目录看不到该 scope |

解析规则只有一条：**最长前缀赢**。personal 嵌在 work 之下时，personal 目录里只剩 common + personal，work 的记忆不会出现；没命中任何路径就只剩 `always` 的 scope。

## 目录结构

一个 scope 目录里只有三样东西：

```
MEMORY.md                 索引
memories/<名字>.md        通用条目
projects/<项目>/          项目条目
projects/<项目>/MEMORY.md 项目索引
```

写一条记忆 = 新建一个文件 + 在对应索引里补一行。索引是增量维护的，不会重写你手改过的内容。

## 四个工具

| 工具 | 作用 |
|---|---|
| `memory_context` | 当前目录属于哪个 scope、项目名、索引 |
| `memory_search` | 在可见 scope 和当前项目里搜，返回文件、行号、命中行 |
| `memory_write` | 写一条；同名写入视为更新；含密钥直接拒绝 |
| `memory_forget` | 先列出命中，`confirm: true` 才删文件并清理索引 |

## 视图

侧边栏的「记忆」图标打开主栏仪表盘：顶部迷你 KPI，下面是「记忆网络」（scope → 项目，彩色曲线连接，点节点联动筛选）、「活动泳道」（每个 scope 近 14 天）、「最近记忆」、健康检查和可筛选的条目表；点条目在右侧抽屉读原文，顶部搜索覆盖全部 scope。每个会话还有「记忆活动」标签页，只保留两块：本会话注入的记忆（scope/项目/预算环/摘要预览，可查看完整注入内容）和会话调用（按轮次分组的轨道；点开看入参、召回、截断和原始返回，写入调用也能看写入内容）。`projects/_old` 归档不计入。只读，写入仍走工具。数据接口是 `POST /api/dsh-memory/query`，只接受 `overview`、`session`、`catalog`、`entries`、`read`、`search`，只读 scope 内的 `.md`。

## 安全边界

- **密钥**：写之前扫私钥、常见 token 格式、`KEY=value` 形式的密码（含 `_TOKEN` 这类后缀和中文键名）、身份证、Luhn 通过的银行卡号。只写 `${VAR}`、`$VAR`、`<...>` 这类变量名会放行；某一行确需豁免可以加 `memory-allow`。
- **不做的事**：不加密、不同步远端、不删除对话记录、不接管其他工具的记忆目录。git 提交只在本机，永不 push。

## 限制

- 只支持 DeepSeek Harness，没有命令行入口。
- 记忆是纯文本，谁有这个目录的读权限谁就能读。
- 没有按时间过期的自动清理；`valid_until` 只记录，不参与过滤。
- 编辑器里直接改文件不会触发提交，要靠下一次工具调用或手动 commit。
- 写入不做文件锁，假定同一时间只有一个会话在写。
