# Memory

Local, git-backed Markdown memory for DeepSeek Harness. At each step the plugin injects a profile and the indexes that match the session directory; four tools let the model look things up, write durable notes, and forget them.

## Why

- **Across sessions.** Decisions, preferences, and pitfalls become files that the next session can search instead of re-learning.
- **Scoped by directory.** A personal tree and a work tree can live side by side without seeing each other.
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
| `profile` | `PROFILE.md` | Resident profile injected into the prompt, relative to `root` |
| `scopes` | one scope named `memory` | One independent memory directory per scope |
| `budgetChars` | `6000` | Hard character cap for the injected digest |
| `autoCommit` | `false` | Commit touched files in the nearest git repository; never pushes |
| `readOnly` | `false` | Disable writes and deletes |
| `denyPatterns` | `[]` | Extra regular expressions that block a write |
| `projects` | `{}` | Exact-directory to project-name overrides; defaults to the directory name |

### Scope

| Key | Meaning |
|---|---|
| `id` | Lowercase identifier shown in tool output |
| `dir` | Path, relative to `root` or absolute |
| `always` | Visible from every directory (usually `common`) |
| `paths` | Directory prefixes that activate this scope |

Resolution is **longest prefix wins**. If `personal` sits under `work`, a directory inside `personal` sees `common` + `personal` only; nothing matches, and only `always` scopes remain.

## Layout

```
MEMORY.md                 index
memories/<name>.md        shared entries
projects/<project>/       project entries
projects/<project>/MEMORY.md
```

One memory is one file. Writing appends a line to the matching index; indexes are updated incrementally and existing formatting is preserved.

## Tools

| Tool | Purpose |
|---|---|
| `memory_context` | Active scopes, project, and indexes for this directory |
| `memory_search` | Search visible scopes and the current project |
| `memory_write` | Write one entry; reusing a name updates it; secrets are refused |
| `memory_forget` | List matches, then delete with `confirm: true` |

## View

The plugin adds a **Memory** icon to the sidebar. It opens a main-column dashboard:

- **Header**: title, store path, four mini KPIs (entries, projects, added in 7 days, disk size), search and refresh.
- **Memory network**: one column per scope, scope cards emphasized with an identity color and colored curves into project nodes; clicking a scope or project filters the entry table below.
- **Activity lanes**: one lane per scope over the last 14 days, bar height showing how many entries changed that day.
- **Recent memories**: a compact list ordered by update time; click to read.
- **Health**: missing index lines, missing descriptions, oversized entries, duplicate names.
- **Entries**: filter by scope and type, click a row to read it in a drawer; the top search box searches content across every scope and shows file, line, and the matching line.
- **Session activity**: a **Memory activity** tab on every conversation. A hero header carries the session id, a live dot, and four mini KPIs; the left side groups calls by turn into a rail of tool-colored cards with hit/file/character chips and truncation badges (click for a tabbed drawer with overview, parameters, recalled hits with highlights, character cap, truncation state, and raw result); the right side shows an injection budget ring, tool mix, and recall summary; below, the memories written in this session open in the same drawer.

Read-only: no editing or deleting; writes still go through `memory_write`. Entries under `projects/_old` stay out of the dashboard.

The page reads `POST /api/dsh-memory/query`, a same-origin Host route with the same browser authentication. It accepts `overview`, `session`, `catalog`, `entries`, `read`, and `search`, and only reads `.md` files inside a scope.

## Safety

- Secrets: private keys, common token formats, `KEY=value` passwords (including `_TOKEN` suffixes and Chinese key names), ID numbers, and Luhn-valid card numbers are refused. `${VAR}`, `$VAR`, and `<...>` placeholders pass; add `memory-allow` to a line for an explicit exemption.
- No encryption, no remote sync, no conversation-log deletion, no adoption of other tools' memory directories. Git commits stay local.

## Limits

- DeepSeek Harness only; there is no CLI.
- The store is plain text: anyone who can read the directory can read the memories.
- `valid_until` is recorded but not enforced.
- Editing files outside the tools does not trigger a commit.
- Writes assume a single writer; there is no file lock.

## License

MIT
