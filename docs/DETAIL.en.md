# Memory

Local Markdown memory for DeepSeek Harness: the profile and indexes for the current directory are injected into the prompt, and four tools read and write the store.

## What it does

- **Across sessions.** Decisions, preferences, and pitfalls become files that the next session can search.
- **Scoped by directory.** Personal and work trees can share one machine without seeing each other.
- **Plain Markdown.** Any editor, grep, or agent can read the store. Git history is optional.

## Install

- Desktop: **Plugins** → **Add plugin** → pick this directory (or the npm package name).
- Start a new session; the tool list should show `memory_context`, `memory_search`, `memory_write`, and `memory_forget`.

## Configure

Override the row in the profile's `cordis.patch.yml`:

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

| Key | Default | Meaning |
|---|---|---|
| `root` | `~/.dsh-memory` | Base directory for relative paths |
| `profile` | `PROFILE.md` | Resident profile, relative to `root` |
| `scopes` | one scope named `memory` | One independent memory directory per scope |
| `budgetChars` | `6000` | Hard cap for the injected digest |
| `autoCommit` | `false` | Commit touched files in the nearest git repository; never pushes |
| `readOnly` | `false` | Disable writes and deletes |
| `denyPatterns` | `[]` | Extra regular expressions that block a write |
| `projects` | `{}` | Exact-directory to project-name overrides |

### Scope

| Key | Meaning |
|---|---|
| `id` | Lowercase identifier shown in tool output |
| `dir` | Path, relative to `root` or absolute |
| `always` | Visible from every directory |
| `paths` | Directory prefixes that activate the scope |

Resolution is **longest prefix wins**. If `personal` sits under `work`, a directory inside `personal` sees `common` + `personal`; if nothing matches, only `always` scopes remain.

## Layout

```
MEMORY.md                 index
memories/<name>.md        shared entries
projects/<project>/       project entries
projects/<project>/MEMORY.md
```

One memory is one file. Writing appends a line to the matching index and preserves existing formatting.

## Tools

| Tool | Purpose |
|---|---|
| `memory_context` | Active scopes, project, and indexes |
| `memory_search` | Search visible scopes and the current project |
| `memory_write` | Write one entry; reusing a name updates it; secrets are refused |
| `memory_forget` | List matches, then delete with `confirm: true` |

## View

The **Memory** icon opens a main-column dashboard: mini KPIs, a **memory network** (scope → projects with colored curves and click-to-filter), **activity lanes** per scope over 14 days, **recent memories**, health checks, and a filterable entry table; click a row to read it in a drawer, and the top search covers every scope. Every conversation also has a **Memory activity** tab with two blocks: the memory injected into this session (scopes, project, budget ring, digest preview, full injected content) and session calls (grouped by turn; click for parameters, recall, truncation, and raw result, including written content). `projects/_old` archives are excluded. It is read-only; writes still go through the tools. Data comes from `POST /api/dsh-memory/query`, which accepts `overview`, `session`, `catalog`, `entries`, `read`, and `search` and reads only `.md` files inside a scope.

## Safety and limits

- Secrets: private keys, token formats, `KEY=value` passwords (including `_TOKEN` suffixes and Chinese key names), ID numbers, and Luhn-valid card numbers are refused. `${VAR}`, `$VAR`, and `<...>` pass; add `memory-allow` to a line for an explicit exemption.
- No encryption, no remote sync, no conversation-log deletion. Git commits stay local.
- DeepSeek Harness only; no CLI. `valid_until` is recorded but not enforced.
