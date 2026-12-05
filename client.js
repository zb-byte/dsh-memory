/**
 * dsh-memory 的浏览器半边：一个只读的记忆浏览页 + 侧边栏图标。
 *
 * 这个文件不经过构建，直接由 __ModuleLoader__ 加载；React 从浏览器模块表拿，
 * 样式用宿主主题变量，卸载时随组件一起移除。
 */
window.__ModuleLoader__.load({
  id: '@zb-byte/dsh-memory',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React

    const NS = 'dsh-memory'
    const ROUTE = '/api/dsh-memory/query'

    const EN = {
      title: 'Memory',
      search: 'Search all memory',
      refresh: 'Refresh',
      shared: 'Shared',
      projects: 'Projects',
      select: 'Select an entry to read it.',
      empty: 'No entries in this scope.',
      loading: 'Loading…',
      results: 'Search results',
      noResults: 'No memory matched.',
      failed: 'Failed to load memory.',
      line: 'line',
    }
    const ZH = {
      title: '记忆',
      search: '搜索全部记忆',
      refresh: '刷新',
      shared: '通用',
      projects: '项目',
      select: '选一条记忆查看内容。',
      empty: '这个范围里还没有条目。',
      loading: '加载中…',
      results: '搜索结果',
      noResults: '没有匹配的记忆。',
      failed: '记忆加载失败。',
      line: '行',
    }

    async function query(body) {
      let response
      try {
        response = await fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
      } catch {
        throw new Error('memory route unreachable')
      }
      let payload
      try {
        payload = await response.json()
      } catch {
        throw new Error(`memory route HTTP ${response.status}`)
      }
      if (payload?.ok !== true) throw new Error(payload?.error ?? `memory route HTTP ${response.status}`)
      return payload.value
    }

    const CSS = `
      .dm-page, .dm-page * { box-sizing: border-box; }
      .dm-page { height: 100%; display: flex; flex-direction: column; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); }
      .dm-head { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-title { font-size: 15px; font-weight: 600; line-height: 1.2; }
      .dm-root { font-size: 11px; color: var(--dsw-alias-label-secondary); margin-top: 3px; }
      .dm-search { margin-left: auto; width: 280px; max-width: 40vw; padding: 7px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: inherit; font-size: 12px; }
      .dm-search:focus { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; }
      .dm-refresh { padding: 7px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: inherit; font-size: 12px; cursor: pointer; }
      .dm-error { padding: 8px 18px; font-size: 12px; color: var(--dsw-alias-state-error-primary); border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 180px 340px minmax(0, 1fr); }
      .dm-scopes { overflow: auto; padding: 10px; border-right: 1px solid var(--dsw-alias-border-l1); }
      .dm-scope { width: 100%; display: flex; justify-content: space-between; gap: 8px; padding: 7px 8px; margin-bottom: 2px; border: 0; border-radius: 6px; background: transparent; color: inherit; font-size: 12px; text-align: left; cursor: pointer; }
      .dm-scope:hover { background: var(--dsw-alias-bg-layer-1); }
      .dm-scope[data-active="true"] { background: var(--dsw-alias-bg-layer-2); font-weight: 600; }
      .dm-count { color: var(--dsw-alias-label-secondary); font-weight: 400; }
      .dm-list { overflow: auto; padding: 10px; border-right: 1px solid var(--dsw-alias-border-l1); }
      .dm-section { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--dsw-alias-label-secondary); margin: 12px 6px 6px; }
      .dm-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
      .dm-chip { padding: 4px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: inherit; font-size: 11px; cursor: pointer; }
      .dm-chip[data-active="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
      .dm-item { width: 100%; display: block; padding: 8px; border: 0; border-radius: 6px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
      .dm-item:hover { background: var(--dsw-alias-bg-layer-1); }
      .dm-item[data-active="true"] { background: var(--dsw-alias-bg-layer-2); }
      .dm-item-name { font-size: 12px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-item-desc { margin-top: 3px; font-size: 11px; line-height: 1.45; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .dm-detail { overflow: auto; padding: 14px 18px; }
      .dm-detail-head { display: flex; align-items: baseline; gap: 8px; margin-bottom: 10px; }
      .dm-detail-file { font-size: 11px; color: var(--dsw-alias-label-secondary); word-break: break-all; }
      .dm-detail pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 1.6; }
      .dm-hint { padding: 20px 6px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .dm-result { padding: 8px; border-radius: 6px; cursor: pointer; }
      .dm-result:hover { background: var(--dsw-alias-bg-layer-1); }
      .dm-result-file { font-size: 11px; color: var(--dsw-alias-brand-primary); word-break: break-all; }
      .dm-result-line { margin-top: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    `

    function MemoryIcon(props) {
      const size = typeof props?.size === 'number' ? props.size : 20
      const active = props?.active === true
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: active ? 2 : 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        h('path', { d: 'M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v15l-7.5-4.2L4.5 20V5A1.5 1.5 0 0 1 6 3.5z' }),
      )
    }

    function MemoryPage({ t }) {
      const [catalog, setCatalog] = useState(null)
      const [error, setError] = useState('')
      const [scopeId, setScopeId] = useState('')
      const [project, setProject] = useState('')
      const [entries, setEntries] = useState([])
      const [queryText, setQueryText] = useState('')
      const [results, setResults] = useState(null)
      const [selected, setSelected] = useState(null)
      const [loading, setLoading] = useState(true)

      const loadCatalog = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          const value = await query({ action: 'catalog' })
          setCatalog(value)
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        void loadCatalog()
      }, [loadCatalog])

      useEffect(() => {
        if (catalog === null) return
        if (!catalog.scopes.some((scope) => scope.id === scopeId)) {
          setScopeId(catalog.scopes[0]?.id ?? '')
        }
      }, [catalog, scopeId])

      const scope = useMemo(
        () => (catalog === null ? undefined : catalog.scopes.find((item) => item.id === scopeId)),
        [catalog, scopeId],
      )

      useEffect(() => {
        if (scope === undefined) {
          setEntries([])
          return undefined
        }
        if (project === '') {
          setEntries(scope.entries)
          return undefined
        }
        let cancelled = false
        query({ action: 'entries', scope: scope.id, project })
          .then((value) => {
            if (!cancelled) setEntries(value.entries)
          })
          .catch((cause) => {
            if (!cancelled) setError(String(cause?.message ?? cause))
          })
        return () => {
          cancelled = true
        }
      }, [scope, project])

      useEffect(() => {
        const text = queryText.trim()
        if (text === '') {
          setResults(null)
          return undefined
        }
        const timer = setTimeout(() => {
          query({ action: 'search', query: text })
            .then((value) => setResults(value.results))
            .catch((cause) => setError(String(cause?.message ?? cause)))
        }, 250)
        return () => clearTimeout(timer)
      }, [queryText])

      const openEntry = useCallback(async (targetScope, file) => {
        setSelected({ scope: targetScope, file, content: '', loading: true })
        try {
          const value = await query({ action: 'read', scope: targetScope, file })
          setSelected({ scope: targetScope, file, content: value.content, loading: false })
        } catch (cause) {
          setSelected({ scope: targetScope, file, content: '', loading: false, error: String(cause?.message ?? cause) })
        }
      }, [])

      const total = (item) => item.entries.length + item.projects.reduce((sum, entry) => sum + entry.count, 0)

      return h(
        'div',
        { className: 'dm-page' },
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h(
          'div',
          { className: 'dm-head' },
          h(
            'div',
            null,
            h('div', { className: 'dm-title' }, t('title')),
            catalog === null ? null : h('div', { className: 'dm-root' }, catalog.root),
          ),
          h('input', {
            className: 'dm-search',
            value: queryText,
            placeholder: t('search'),
            onChange: (event) => setQueryText(event.target.value),
          }),
          h('button', { className: 'dm-refresh', onClick: loadCatalog, type: 'button' }, t('refresh')),
        ),
        error === '' ? null : h('div', { className: 'dm-error' }, `${t('failed')} ${error}`),
        h(
          'div',
          { className: 'dm-body' },
          h(
            'div',
            { className: 'dm-scopes' },
            catalog === null
              ? null
              : catalog.scopes.map((item) =>
                  h(
                    'button',
                    {
                      key: item.id,
                      type: 'button',
                      className: 'dm-scope',
                      'data-active': String(item.id === scopeId),
                      onClick: () => {
                        setScopeId(item.id)
                        setProject('')
                      },
                    },
                    h('span', null, item.id),
                    h('span', { className: 'dm-count' }, String(total(item))),
                  ),
                ),
          ),
          h(
            'div',
            { className: 'dm-list' },
            scope === undefined
              ? null
              : h(
                  React.Fragment,
                  null,
                  h('div', { className: 'dm-section' }, t('projects')),
                  h(
                    'div',
                    { className: 'dm-chips' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'dm-chip',
                        'data-active': String(project === ''),
                        onClick: () => setProject(''),
                      },
                      `${t('shared')} ${scope.entries.length}`,
                    ),
                    scope.projects.map((item) =>
                      h(
                        'button',
                        {
                          key: item.key,
                          type: 'button',
                          className: 'dm-chip',
                          'data-active': String(project === item.key),
                          onClick: () => setProject(item.key),
                        },
                        `${item.key} ${item.count}`,
                      ),
                    ),
                  ),
                  results !== null
                    ? h(
                        React.Fragment,
                        null,
                        h('div', { className: 'dm-section' }, t('results')),
                        results.length === 0
                          ? h('div', { className: 'dm-hint' }, t('noResults'))
                          : results.map((result) =>
                              h(
                                'div',
                                {
                                  key: `${result.scope}:${result.file}`,
                                  className: 'dm-result',
                                  onClick: () => openEntry(result.scope, result.file),
                                },
                                h('div', { className: 'dm-result-file' }, `${result.scope} · ${result.file}`),
                                result.matches.map((match) =>
                                  h(
                                    'div',
                                    { key: match.line, className: 'dm-result-line' },
                                    `${t('line')} ${match.line} · ${match.text}`,
                                  ),
                                ),
                              ),
                            ),
                      )
                    : entries.length === 0
                      ? h('div', { className: 'dm-hint' }, loading ? t('loading') : t('empty'))
                      : entries.map((entry) =>
                          h(
                            'button',
                            {
                              key: entry.file,
                              type: 'button',
                              className: 'dm-item',
                              'data-active': String(selected?.file === entry.file),
                              onClick: () => openEntry(scopeId, entry.file),
                            },
                            h('div', { className: 'dm-item-name' }, entry.name),
                            h('div', { className: 'dm-item-desc' }, entry.description),
                          ),
                        ),
                ),
          ),
          h(
            'div',
            { className: 'dm-detail' },
            selected === null
              ? h('div', { className: 'dm-hint' }, t('select'))
              : h(
                  React.Fragment,
                  null,
                  h(
                    'div',
                    { className: 'dm-detail-head' },
                    h('div', { className: 'dm-detail-file' }, `${selected.scope} · ${selected.file}`),
                  ),
                  selected.error === undefined
                    ? h('pre', null, selected.loading ? t('loading') : selected.content)
                    : h('div', { className: 'dm-error' }, selected.error),
                ),
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'dsh-memory: locale')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          const disposeMain = ctx.slots.inject('main', () =>
            ctx.slots.register(
              { name: 'main', key: 'dsh-memory', locale: NS },
              (props) => h(MemoryPage, { ...props, t }),
            ),
          )
          const disposeIcon = ctx.slots.inject('sidebar.panellist', () =>
            ctx.slots.register(
              {
                name: 'sidebar.panellist',
                id: 'dsh-memory',
                order: 20,
                label: () => t('title'),
                locale: NS,
              },
              MemoryIcon,
            ),
          )
          return () => {
            disposeMain()
            disposeIcon()
          }
        }, 'dsh-memory: view')
      },
    }
  },
})
