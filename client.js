/**
 * dsh-memory 的浏览器半边：记忆概览仪表盘 + 浏览/搜索抽屉。
 *
 * 不经过构建，直接由 __ModuleLoader__ 加载；React 从浏览器模块表取，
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
    const TYPES = ['user', 'feedback', 'project', 'reference']
    const TYPE_COLORS = {
      user: 'var(--dsw-alias-brand-primary)',
      feedback: 'var(--dsw-alias-state-warn-primary)',
      project: 'var(--dsw-alias-state-success-primary)',
      reference: 'var(--dsw-alias-label-secondary)',
    }

    const EN = {
      title: 'Memory',
      search: 'Search memory content',
      refresh: 'Refresh',
      loading: 'Loading…',
      failed: 'Failed to load memory.',
      noResults: 'No memory matched.',
      kpiEntries: 'Entries',
      kpiProjects: 'Projects',
      kpiAdded: 'Added · 7 days',
      kpiUpdated: 'Updated · 7 days',
      kpiBytes: 'On disk',
      hint30: '{n} in 30 days',
      hintScopes: '{n} scopes',
      hintTotal: '{n} total',
      activity: 'Activity · 8 weeks',
      activityHint: 'Entries touched per day',
      last7: 'Last 7 days',
      types: 'By type',
      health: 'Health',
      healthy: 'All checks passed',
      stale: 'Missing from index',
      missingDesc: 'No description',
      oversized: 'Oversized',
      duplicates: 'Duplicate names',
      allScopes: 'All scopes',
      allTypes: 'All types',
      recent: 'Recent entries',
      results: 'Search results',
      name: 'Name',
      location: 'Location',
      type: 'Type',
      updated: 'Updated',
      size: 'Size',
      empty: 'No entries match.',
      select: 'Select an entry to read it.',
      close: 'Close',
      copy: 'Copy path',
      copied: 'Copied',
      always: 'always',
      user: 'user',
      feedback: 'feedback',
      project: 'project',
      reference: 'reference',
      lines: 'lines',
      date: 'Date',
      count: 'Count',
      sessionTab: 'Memory activity',
      sessionLive: 'live',
      context: 'Context',
      write: 'Write',
      forget: 'Forget',
      callsHint: 'sum of the four memory tools',
      ofWhich: 'of which',
      turns: 'turns',
      toolMix: 'Tool mix',
      recallSummary: 'Recall summary',
      avgChars: 'avg chars',
      truncatedCalls: 'truncated',
      usage: 'used',
      overview: 'Overview',
      topHits: 'Top hits',
      viewAll: 'View all',
      index: 'Index',
      jsonView: 'JSON',
      formView: 'Fields',
      query: 'Query',
      sessionCalls: 'Memory calls',
      sessionSearch: 'Searches',
      sessionWrite: 'Writes',
      sessionForget: 'Forgets',
      sessionTimeline: 'Calls in this session',
      sessionWrites: 'Memories written in this session',
      sessionEmpty: 'This session has not used memory yet.',
      sessionPending: 'pending',
      sessionInjection: 'Memory injected into this session',
      distribution: 'Call mix',
      network: 'Memory network',
      swimlane: 'Activity lanes',
      last14: 'last 14 days',
      kpiScopes: 'scopes',
      entriesTitle: 'Entries',
      statusOk: 'ok',
      statusError: 'error',
      searchedScopes: 'searched',
      sessionNoWrites: 'This session has not written a memory yet.',
      params: 'Parameters',
      recall: 'Recall',
      truncation: 'Truncation',
      raw: 'Raw result',
      hits: 'hits',
      files: 'files',
      chars: 'chars',
      complete: 'complete',
      truncatedBadge: 'truncated',
      noMatch: 'No memory matched.',
      written: 'Written content',
      deleted: 'Deleted files',
      sessionEmptyHint: 'This session ({id}) has not called a memory tool yet. Each conversation only shows its own calls; open the conversation where you used memory. Ask the agent to search or remember something here to create one.',
      sessionChars: 'chars',
      createdEntry: 'created',
      updatedEntry: 'updated',
      truncated: 'Showing the first 100; narrow the filters to see more ({n} total).',
    }
    const ZH = {
      title: '记忆',
      search: '搜索记忆内容',
      refresh: '刷新',
      loading: '加载中…',
      failed: '记忆加载失败。',
      noResults: '没有匹配的记忆。',
      kpiEntries: '条目总数',
      kpiProjects: '项目',
      kpiAdded: '7 天新增',
      kpiUpdated: '7 天更新',
      kpiBytes: '占用空间',
      hint30: '30 天 {n} 条',
      hintScopes: '{n} 个范围',
      hintTotal: '合计 {n}',
      activity: '活动 · 近 8 周',
      activityHint: '每天被动过的条目数',
      last7: '近 7 天',
      types: '类型分布',
      health: '健康',
      healthy: '全部正常',
      stale: '索引缺条目',
      missingDesc: '缺描述',
      oversized: '超大条目',
      duplicates: '重名',
      allScopes: '全部范围',
      allTypes: '全部类型',
      recent: '最近更新',
      results: '搜索结果',
      name: '名称',
      location: '位置',
      type: '类型',
      updated: '更新',
      size: '大小',
      empty: '没有匹配的条目。',
      select: '选一条记忆查看内容。',
      close: '关闭',
      copy: '复制路径',
      copied: '已复制',
      always: '常驻',
      user: '用户',
      feedback: '反馈',
      project: '项目',
      reference: '参考',
      lines: '行',
      date: '日期',
      count: '数量',
      sessionTab: '记忆活动',
      sessionLive: '实时',
      context: '上下文',
      write: '写入',
      forget: '遗忘',
      callsHint: '四类记忆工具之和',
      ofWhich: '其中',
      turns: '轮',
      toolMix: '工具构成',
      recallSummary: '召回摘要',
      avgChars: '平均字符',
      truncatedCalls: '截断',
      usage: '已用',
      overview: '概览',
      topHits: '命中预览',
      viewAll: '查看全部',
      index: '索引',
      jsonView: 'JSON',
      formView: '字段',
      query: '查询',
      sessionCalls: '记忆调用',
      sessionSearch: '搜索',
      sessionWrite: '写入',
      sessionForget: '遗忘',
      sessionTimeline: '本会话的调用',
      sessionWrites: '本会话生成的记忆',
      sessionEmpty: '本会话还没有用过记忆。',
      sessionPending: '等待结果',
      sessionInjection: '本会话注入的记忆',
      distribution: '调用构成',
      network: '记忆网络',
      swimlane: '活动泳道',
      last14: '近 14 天',
      kpiScopes: '个范围',
      entriesTitle: '全部条目',
      statusOk: '成功',
      statusError: '失败',
      searchedScopes: '搜索范围',
      sessionNoWrites: '本会话还没有写入记忆。',
      params: '入参',
      recall: '召回',
      truncation: '截断',
      raw: '原始返回',
      hits: '条命中',
      files: '个文件',
      chars: '字符',
      complete: '完整',
      truncatedBadge: '已截断',
      noMatch: '没有匹配。',
      written: '写入内容',
      deleted: '删除的文件',
      sessionEmptyHint: '本会话（{id}）还没有调用记忆工具。活动只统计当前会话；如果你在别的会话里用过记忆，请切到那个会话查看。在当前会话里让 agent「搜一下记忆」或「记住…」也会产生记录。',
      sessionChars: '字符',
      createdEntry: '新建',
      updatedEntry: '更新',
      truncated: '只显示前 100 条，用筛选缩小范围（共 {n} 条）。',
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

    const pad = (value) => String(value).padStart(2, '0')
    const fmtDate = (ms) => {
      const date = new Date(ms)
      return `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }
    const clock = (ms) => {
      const date = new Date(ms)
      return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    }
    const fmtBytes = (bytes) => {
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }
    const typeLabel = (t, type) => t(type)

    const CSS = `
      .dm-page, .dm-page * { box-sizing: border-box; }
      .dm-page { height: 100%; overflow: auto; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); }
      .dm-wrap { max-width: 1220px; margin: 0 auto; padding: 20px 22px 40px; }
      .dm-head { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
      .dm-title { font-size: 18px; font-weight: 650; letter-spacing: -0.01em; }
      .dm-root { margin-top: 4px; font-size: 11px; color: var(--dsw-alias-label-secondary); word-break: break-all; }
      .dm-head-actions { margin-left: auto; display: flex; align-items: center; gap: 8px; }
      .dm-search { width: 280px; max-width: 46vw; padding: 7px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: inherit; font-size: 12px; }
      .dm-search:focus { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -1px; }
      .dm-btn { padding: 7px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: inherit; font-size: 12px; cursor: pointer; }
      .dm-btn:hover { background: var(--dsw-alias-bg-layer-2); }
      .dm-error { margin-bottom: 14px; padding: 9px 12px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 9px; color: var(--dsw-alias-state-error-primary); font-size: 12px; }
      .dm-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
      .dm-card { background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 14px; }
      .dm-kpi-label { font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .dm-kpi-value { margin-top: 6px; font-size: 22px; font-weight: 650; line-height: 1.1; letter-spacing: -0.02em; }
      .dm-kpi-hint { margin-top: 4px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-charts { display: grid; grid-template-columns: 1.25fr 1fr 0.85fr; gap: 10px; margin-bottom: 14px; }
      .dm-card-title { font-size: 12px; font-weight: 600; margin-bottom: 2px; }
      .dm-card-sub { font-size: 10px; color: var(--dsw-alias-label-secondary); margin-bottom: 10px; }
      .dm-heat { display: block; width: 100%; height: auto; }
      .dm-legend { display: flex; align-items: center; gap: 5px; margin-top: 8px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-legend i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
      .dm-bars text { font-size: 8px; fill: var(--dsw-alias-label-secondary); }
      .dm-bars .dm-bar-label { font-size: 8px; }
      .dm-donut { display: flex; align-items: center; gap: 10px; }
      .dm-donut svg { width: 108px; height: 108px; flex: none; }
      .dm-donut-center { font-size: 18px; font-weight: 650; fill: var(--dsw-alias-label-primary); }
      .dm-donut-sub { font-size: 8px; fill: var(--dsw-alias-label-secondary); }
      .dm-type-list { display: flex; flex-direction: column; gap: 5px; font-size: 10px; }
      .dm-type-row { display: flex; align-items: center; gap: 6px; }
      .dm-type-row i { width: 8px; height: 8px; border-radius: 2px; }
      .dm-type-row b { font-weight: 600; margin-left: auto; }
      .dm-scopes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
      .dm-scope-head { display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 600; }
      .dm-badge { padding: 1px 6px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); font-size: 9px; font-weight: 400; color: var(--dsw-alias-label-secondary); }
      .dm-scope-value { margin-top: 8px; font-size: 24px; font-weight: 650; line-height: 1; }
      .dm-scope-meta { margin-top: 5px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-typebar { display: flex; height: 5px; border-radius: 3px; overflow: hidden; margin-top: 10px; background: var(--dsw-alias-bg-layer-2); }
      .dm-typebar span { display: block; height: 100%; }
      .dm-type-mini { display: flex; gap: 10px; margin-top: 6px; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-health { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-bottom: 14px; }
      .dm-health-title { font-size: 11px; font-weight: 600; }
      .dm-health-row { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-health-row b { color: var(--dsw-alias-label-primary); font-size: 11px; margin-left: 4px; }
      .dm-health-row .dm-warn { color: var(--dsw-alias-state-warn-primary); }
      .dm-health-ok { color: var(--dsw-alias-state-success-primary); font-size: 10px; }
      .dm-list { padding: 0; overflow: hidden; }
      .dm-list-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-list-title { font-size: 12px; font-weight: 600; margin-right: 4px; }
      .dm-chip { padding: 4px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; background: transparent; color: inherit; font-size: 10px; cursor: pointer; }
      .dm-chip[data-active="true"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
      .dm-table { width: 100%; border-collapse: collapse; font-size: 11px; }
      .dm-table th { text-align: left; font-weight: 500; color: var(--dsw-alias-label-secondary); font-size: 10px; padding: 7px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-table td { padding: 8px 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); vertical-align: top; }
      .dm-table tr:last-child td { border-bottom: 0; }
      .dm-table tbody tr { cursor: pointer; }
      .dm-table tbody tr:hover td { background: var(--dsw-alias-bg-layer-2); }
      .dm-name { font-size: 11px; font-weight: 600; }
      .dm-desc { margin-top: 2px; font-size: 10px; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .dm-type { display: inline-flex; align-items: center; gap: 4px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-type i { width: 7px; height: 7px; border-radius: 2px; }
      .dm-muted { color: var(--dsw-alias-label-secondary); font-size: 10px; }
      .dm-empty { padding: 28px 14px; text-align: center; font-size: 11px; color: var(--dsw-alias-label-secondary); }
      .dm-result { display: block; width: 100%; padding: 9px 14px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); background: transparent; color: inherit; text-align: left; cursor: pointer; font-size: 11px; }
      .dm-result:hover { background: var(--dsw-alias-bg-layer-2); }
      .dm-result-file { color: var(--dsw-alias-brand-primary); font-size: 10px; word-break: break-all; }
      .dm-result-line { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-hero-main { position: relative; display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding: 20px 22px; margin-bottom: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 16px; background: radial-gradient(120% 140% at 0% 0%, color-mix(in srgb, #a78bfa 16%, transparent), transparent 55%), var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .dm-hero-main::after { content: ''; position: absolute; inset: -40% 40% auto -20%; height: 120px; background: radial-gradient(circle, color-mix(in srgb, #60a5fa 22%, transparent), transparent 65%); pointer-events: none; }
      .dm-hero-left { position: relative; z-index: 1; min-width: 190px; }
      .dm-eyebrow { font-size: 9px; letter-spacing: 0.18em; color: var(--dsw-alias-label-secondary); margin-bottom: 6px; }
      .dm-hero-kpis { display: flex; gap: 8px; flex-wrap: wrap; position: relative; z-index: 1; }
      .dm-mini { min-width: 88px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); }
      .dm-mini-label { display: block; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-mini-value { display: block; margin-top: 3px; font-size: 17px; font-weight: 650; letter-spacing: -0.02em; }
      .dm-hero-actions { margin-left: auto; display: flex; gap: 8px; align-items: center; position: relative; z-index: 1; }
      .dm-bento { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr); gap: 12px; margin-bottom: 14px; }
      .dm-bento-right { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .dm-network-card { min-width: 0; }
      .dm-card-head { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
      .dm-card-head .dm-pills { margin: 0; margin-left: auto; }
      .dm-net { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .dm-net-col { min-width: 0; }
      .dm-net-scope { display: flex; align-items: center; gap: 8px; width: 100%; padding: 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 12%, transparent), transparent 70%), var(--dsw-alias-bg-layer-2); color: inherit; text-align: left; cursor: pointer; position: relative; padding-bottom: 16px; }
      .dm-net-scope::before { content: ''; position: absolute; inset: 0 0 auto; height: 2px; border-radius: 2px; background: var(--tone); opacity: 0.9; }
      .dm-net-scope[data-active="true"] { border-color: var(--tone); box-shadow: 0 0 0 1px color-mix(in srgb, var(--tone) 40%, transparent); }
      .dm-net-avatar { width: 26px; height: 26px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 700; color: var(--tone); border: 1px solid var(--tone); background: color-mix(in srgb, var(--tone) 14%, transparent); }
      .dm-net-body { display: flex; flex-direction: column; min-width: 0; }
      .dm-net-name { font-size: 11px; font-weight: 650; }
      .dm-net-meta { font-size: 9px; color: var(--dsw-alias-label-secondary); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .dm-net-count { margin-left: auto; font-size: 15px; font-weight: 650; color: var(--tone); }
      .dm-net-scope .dm-typebar { position: absolute; left: 10px; right: 10px; bottom: 3px; height: 3px; margin: 0; }
      .dm-net-children { position: relative; padding-left: 28px; margin-top: 6px; }
      .dm-net-lines { position: absolute; left: 0; top: 0; }
      .dm-net-project { display: flex; align-items: center; gap: 7px; width: 100%; height: 52px; margin-bottom: 6px; padding: 0 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: inherit; font-size: 10px; text-align: left; cursor: pointer; }
      .dm-net-project:hover { border-color: var(--tone); }
      .dm-net-project[data-active="true"] { border-color: var(--tone); box-shadow: 0 0 0 1px color-mix(in srgb, var(--tone) 35%, transparent); }
      .dm-net-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--tone); flex: none; }
      .dm-net-project-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-net-project-count { margin-left: auto; color: var(--tone); font-weight: 650; }
      .dm-net-empty { padding: 12px 0 0 28px; color: var(--dsw-alias-label-secondary); font-size: 10px; }
      .dm-swim { display: flex; flex-direction: column; gap: 4px; }
      .dm-swim-axis { display: flex; align-items: center; font-size: 8px; color: var(--dsw-alias-label-secondary); }
      .dm-swim-axis-label { width: 72px; flex: none; }
      .dm-swim-axis-cells { flex: 1; display: grid; grid-template-columns: repeat(14, minmax(0, 1fr)); gap: 3px; }
      .dm-swim-axis-cells span { overflow: hidden; white-space: nowrap; }
      .dm-swim-row { display: flex; align-items: center; gap: 4px; }
      .dm-swim-label { width: 72px; flex: none; display: flex; align-items: center; gap: 5px; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-swim-label i { width: 6px; height: 6px; border-radius: 50%; }
      .dm-swim-cells { flex: 1; display: grid; grid-template-columns: repeat(14, minmax(0, 1fr)); gap: 3px; align-items: end; height: 30px; }
      .dm-swim-cell { display: flex; align-items: flex-end; height: 100%; }
      .dm-swim-cell i { display: block; width: 100%; border-radius: 2px; }
      .dm-swim-total { width: 26px; text-align: right; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-recent { display: flex; flex-direction: column; }
      .dm-recent-row { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 0; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); background: transparent; color: inherit; text-align: left; cursor: pointer; }
      .dm-recent-row:last-child { border-bottom: 0; }
      .dm-recent-tone { width: 3px; height: 26px; border-radius: 2px; flex: none; }
      .dm-recent-body { display: flex; flex-direction: column; min-width: 0; flex: 1; }
      .dm-recent-name { font-size: 10px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-recent-desc { font-size: 9px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-recent-time { font-size: 9px; color: var(--dsw-alias-label-secondary); flex: none; }
      .dm-session-kpis { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .dm-session-bento { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 0.85fr); gap: 12px; margin-bottom: 14px; }
      .dm-session-side { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .dm-rail-card { min-width: 0; }
      .dm-turns { display: flex; flex-direction: column; gap: 16px; }
      .dm-turn-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
      .dm-turn-badge { padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 650; color: var(--dsw-alias-brand-primary); border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 45%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent); }
      .dm-turn-meta { font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-spark { display: flex; align-items: flex-end; gap: 2px; margin-left: auto; height: 18px; }
      .dm-spark i { display: block; width: 3px; border-radius: 1px; opacity: 0.8; }
      .dm-rail { position: relative; display: flex; flex-direction: column; gap: 6px; padding-left: 16px; }
      .dm-rail::before { content: ''; position: absolute; left: 4px; top: 4px; bottom: 4px; width: 1px; background: linear-gradient(180deg, var(--dsw-alias-border-l2), transparent); }
      .dm-call-card { position: relative; display: flex; align-items: flex-start; gap: 8px; width: 100%; padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 7%, transparent), transparent 55%), var(--dsw-alias-bg-layer-1); color: inherit; text-align: left; cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease; }
      .dm-call-card:hover { border-color: var(--tone); transform: translateX(2px); }
      .dm-call-dot { position: absolute; left: -16px; top: 14px; width: 7px; height: 7px; border-radius: 50%; background: var(--tone); box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 18%, transparent); }
      .dm-call-body { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: 3px; }
      .dm-call-top { display: flex; align-items: baseline; gap: 8px; }
      .dm-call-tool { font-size: 9px; font-weight: 650; color: var(--tone); text-transform: uppercase; letter-spacing: 0.04em; }
      .dm-call-summary { font-size: 11px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-call-time { margin-left: auto; font-size: 9px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
      .dm-call-chips { display: flex; flex-wrap: wrap; gap: 4px; }
      .dm-call-snippet { font-size: 9px; color: var(--dsw-alias-label-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-call-chevron { color: var(--dsw-alias-label-secondary); font-size: 14px; align-self: center; }
      .dm-side-flex { display: flex; align-items: center; gap: 12px; }
      .dm-side-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .dm-ring { width: 96px; flex: none; }
      .dm-ring svg { width: 96px; height: 96px; display: block; }
      .dm-ring-value { font-size: 16px; font-weight: 650; fill: var(--dsw-alias-label-primary); }
      .dm-ring-label { font-size: 8px; fill: var(--dsw-alias-label-secondary); }
      .dm-stack-tall { height: 10px; }
      .dm-recap-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
      .dm-recap { padding: 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); display: flex; flex-direction: column; gap: 2px; }
      .dm-recap b { font-size: 15px; font-weight: 650; }
      .dm-recap span { font-size: 8px; color: var(--dsw-alias-label-secondary); }
      .dm-write-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .dm-write-card { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--tone); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: inherit; text-align: left; cursor: pointer; }
      .dm-write-card:hover { border-color: var(--tone); }
      .dm-write-top { display: flex; align-items: center; gap: 6px; }
      .dm-write-name { font-size: 11px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-write-desc { font-size: 10px; color: var(--dsw-alias-label-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .dm-call-kpis { align-items: stretch; }
      .dm-call-total { min-width: 150px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); display: flex; flex-direction: column; }
      .dm-mini-sub { font-size: 9px; color: var(--dsw-alias-label-secondary); margin-top: 2px; }
      .dm-stack.dm-stack-mini { height: 4px; margin-top: 7px; }
      .dm-call-children { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 8px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent); }
      .dm-of { font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-call-child { display: inline-flex; align-items: center; gap: 4px; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-call-child i { width: 6px; height: 6px; border-radius: 2px; }
      .dm-call-child b { font-size: 11px; color: var(--dsw-alias-label-primary); }
      .dm-live { display: inline-flex; align-items: center; gap: 5px; margin-top: 6px; font-size: 9px; color: var(--dsw-alias-state-success-primary); }
      .dm-live-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 20%, transparent); animation: dm-pulse 1.8s ease-in-out infinite; }
      @keyframes dm-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
      .dm-session-hero { display: flex; align-items: center; gap: 12px; padding: 18px 20px; margin-bottom: 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent), transparent 62%), var(--dsw-alias-bg-layer-1); }
      .dm-session-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
      .dm-card { transition: border-color 0.15s ease, box-shadow 0.15s ease; }
      .dm-card:hover { border-color: var(--dsw-alias-border-l2); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08); }
      .dm-bar { height: 7px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; margin-top: 10px; }
      .dm-bar span { display: block; height: 100%; border-radius: 999px; transition: width 0.4s ease; }
      .dm-stack { display: flex; height: 10px; border-radius: 999px; overflow: hidden; background: var(--dsw-alias-bg-layer-2); margin-top: 4px; }
      .dm-stack span { display: block; height: 100%; transition: width 0.4s ease; }
      .dm-trunc { align-self: start; padding: 2px 7px; border-radius: 999px; font-size: 9px; color: var(--dsw-alias-state-warn-primary); border: 1px solid var(--dsw-alias-state-warn-primary); }
      .dm-call { width: 100%; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; }
      .dm-call:hover { background: var(--dsw-alias-bg-layer-2); }
      .dm-drawer-wide { width: min(920px, 96vw); }
      .dm-detail-section { margin-bottom: 16px; }
      .dm-detail-title { font-size: 11px; font-weight: 600; color: var(--dsw-alias-label-secondary); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
      .dm-pills { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; }
      .dm-pill { padding: 2px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 999px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-pill-warn { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
      .dm-json { margin: 0; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; line-height: 1.55; white-space: pre-wrap; word-break: break-word; max-height: 320px; overflow: auto; }
      .dm-raw { max-height: 420px; }
      .dm-hit { padding: 7px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-hit:last-child { border-bottom: 0; }
      .dm-hit-file { font-size: 10px; color: var(--dsw-alias-brand-primary); word-break: break-all; }
      .dm-hit-text { margin-top: 2px; font-size: 11px; }
      .dm-timeline { display: flex; flex-direction: column; }
      .dm-call { display: grid; grid-template-columns: 58px 88px minmax(0, 1fr) auto; gap: 10px; padding: 10px 14px; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 11px; }
      .dm-call:last-child { border-bottom: 0; }
      .dm-call-time { color: var(--dsw-alias-label-secondary); font-size: 10px; font-variant-numeric: tabular-nums; }
      .dm-call-main { min-width: 0; }
      .dm-call-title { font-weight: 600; font-size: 11px; }
      .dm-call-arg { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-call-result { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .dm-call-result.dm-err { color: var(--dsw-alias-state-error-primary); }
      .dm-call-badge { align-self: start; justify-self: start; padding: 2px 7px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-write { display: block; width: 100%; padding: 10px 14px; border: 0; border-bottom: 1px solid var(--dsw-alias-border-l1); background: transparent; color: inherit; text-align: left; cursor: pointer; }
      .dm-write:hover { background: var(--dsw-alias-bg-layer-2); }
      .dm-write:last-child { border-bottom: 0; }
      .dm-backdrop { position: fixed; inset: 0; z-index: 40; background: rgba(0,0,0,0.35); display: flex; justify-content: flex-end; animation: dm-fade-in 0.18s ease; backdrop-filter: blur(2px); }
      @keyframes dm-fade-in { from { opacity: 0; } to { opacity: 1; } }
      @keyframes dm-drawer-in { from { transform: translateX(28px); opacity: 0.5; } to { transform: translateX(0); opacity: 1; } }
      .dm-drawer-detail { width: min(980px, 96vw); }
      .dm-detail-head { display: flex; align-items: center; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 10%, transparent), transparent); }
      .dm-detail-icon { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: var(--tone); border: 1px solid color-mix(in srgb, var(--tone) 45%, transparent); background: color-mix(in srgb, var(--tone) 14%, transparent); flex: none; }
      .dm-detail-titlebox { min-width: 0; }
      .dm-detail-title { font-size: 13px; font-weight: 650; }
      .dm-detail-sub { margin-top: 2px; font-size: 10px; color: var(--dsw-alias-label-secondary); }
      .dm-status { margin-left: auto; padding: 2px 8px; border-radius: 999px; font-size: 9px; color: var(--dsw-alias-state-success-primary); border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, transparent); }
      .dm-status-err { color: var(--dsw-alias-state-error-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent); }
      .dm-detail-tabs { display: flex; gap: 2px; padding: 0 12px; border-bottom: 1px solid var(--dsw-alias-border-l1); position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1); }
      .dm-tab { padding: 9px 10px; border: 0; border-bottom: 2px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11px; cursor: pointer; }
      .dm-tab:hover { color: var(--dsw-alias-label-primary); }
      .dm-tab[data-active="true"] { color: var(--dsw-alias-label-primary); border-bottom-color: var(--tone); }
      .dm-tab-body { display: flex; flex-direction: column; gap: 12px; }
      .dm-pipeline { display: flex; align-items: stretch; gap: 4px; flex-wrap: wrap; }
      .dm-pipe-node { flex: 1; min-width: 118px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: linear-gradient(180deg, color-mix(in srgb, var(--tone) 9%, transparent), transparent 65%), var(--dsw-alias-bg-base); }
      .dm-pipe-label { display: block; font-size: 8px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--dsw-alias-label-secondary); }
      .dm-pipe-value { display: block; margin-top: 3px; font-size: 12px; font-weight: 650; word-break: break-word; }
      .dm-pipe-sub { display: block; margin-top: 2px; font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-pipe-arrow { align-self: center; color: var(--dsw-alias-label-secondary); font-size: 12px; }
      .dm-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
      .dm-metric { padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 9px; background: var(--dsw-alias-bg-base); display: flex; flex-direction: column; gap: 2px; }
      .dm-metric b { font-size: 17px; font-weight: 650; }
      .dm-metric span { font-size: 9px; color: var(--dsw-alias-label-secondary); }
      .dm-section-head { display: flex; align-items: center; gap: 8px; font-size: 10px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
      .dm-link { border: 0; background: transparent; color: var(--dsw-alias-brand-primary); font-size: 10px; cursor: pointer; padding: 0 2px; }
      .dm-link:hover { text-decoration: underline; }
      .dm-hit-card { padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); }
      .dm-hit-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; overflow: hidden; margin-bottom: 6px; }
      .dm-hit-group-head { display: flex; align-items: center; gap: 6px; padding: 7px 10px; background: var(--dsw-alias-bg-layer-2); font-size: 10px; color: var(--dsw-alias-brand-primary); }
      .dm-hit-group-file { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dm-hit-line { display: grid; grid-template-columns: 36px minmax(0, 1fr); gap: 8px; padding: 6px 10px; border-top: 1px solid var(--dsw-alias-border-l1); }
      .dm-hit-ln { text-align: right; font-size: 10px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
      .dm-hit-text { font-size: 11px; word-break: break-word; }
      .dm-hl { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 30%, transparent); color: inherit; border-radius: 2px; padding: 0 1px; }
      .dm-kv { display: flex; flex-direction: column; gap: 4px; }
      .dm-kv-row { display: grid; grid-template-columns: 140px minmax(0, 1fr); gap: 10px; padding: 6px 8px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 7px; font-size: 11px; }
      .dm-kv-key { color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10px; }
      .dm-kv-value { word-break: break-word; white-space: pre-wrap; }
      .dm-json-tight { max-height: 220px; }
      @media (max-width: 680px) { .dm-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } .dm-kv-row { grid-template-columns: 100px minmax(0, 1fr); } }
      .dm-drawer { animation: dm-drawer-in 0.22s cubic-bezier(0.2, 0.8, 0.2, 1); width: min(760px, 94vw); height: 100%; background: var(--dsw-alias-bg-layer-1); border-left: 1px solid var(--dsw-alias-border-l2); display: flex; flex-direction: column; box-shadow: -12px 0 40px rgba(0,0,0,0.25); }
      .dm-drawer-head { display: flex; align-items: flex-start; gap: 10px; padding: 14px 16px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
      .dm-drawer-title { font-size: 13px; font-weight: 600; }
      .dm-drawer-path { margin-top: 3px; font-size: 10px; color: var(--dsw-alias-label-secondary); word-break: break-all; }
      .dm-drawer-actions { margin-left: auto; display: flex; gap: 6px; }
      .dm-drawer-body { flex: 1; overflow: auto; padding: 14px 16px 24px; }
      @media (max-width: 980px) {
        .dm-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .dm-session-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dm-charts { grid-template-columns: 1fr 1fr; }
        .dm-scopes { grid-template-columns: 1fr 1fr; }
        .dm-session-grid { grid-template-columns: 1fr; }
        .dm-session-bento { grid-template-columns: 1fr; }
        .dm-bento { grid-template-columns: 1fr; }
        .dm-hero-kpis { width: 100%; }
        .dm-hero-actions { width: 100%; }
      }
      @media (max-width: 680px) {
        .dm-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .dm-charts { grid-template-columns: 1fr; }
        .dm-scopes { grid-template-columns: 1fr; }
        .dm-net { grid-template-columns: 1fr; }
        .dm-write-grid { grid-template-columns: 1fr; }
        .dm-search { width: 100%; max-width: none; }
        .dm-head-actions { width: 100%; }
      }
      .dm-drawer-body pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 1.65; }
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

    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      render() {
        if (this.state.error !== null) {
          return h('div', { className: 'dm-page' }, h('div', { className: 'dm-error' }, String(this.state.error?.message ?? this.state.error)))
        }
        return this.props.children
      }
    }

    function Kpi({ label, value, hint }) {
      return h(
        'div',
        { className: 'dm-card' },
        h('div', { className: 'dm-kpi-label' }, label),
        h('div', { className: 'dm-kpi-value' }, value),
        h('div', { className: 'dm-kpi-hint' }, hint),
      )
    }

    function Health({ health, t }) {
      const items = [
        ['stale', health.staleIndexes],
        ['missingDesc', health.missingDescriptions],
        ['oversized', health.oversized],
        ['duplicates', health.duplicateNames],
      ]
      const clean = items.every(([, value]) => value === 0)
      return h(
        'div',
        { className: 'dm-card dm-health' },
        h('div', { className: 'dm-health-title' }, t('health')),
        clean
          ? h('span', { className: 'dm-health-ok' }, t('healthy'))
          : h(
              'div',
              { className: 'dm-health-row' },
              items.map(([key, value]) =>
                h(
                  'span',
                  { key, className: value > 0 ? 'dm-warn' : '' },
                  t(key),
                  h('b', null, String(value)),
                ),
              ),
            ),
      )
    }

    function Drawer({ selected, t, onClose }) {
      const [copied, setCopied] = useState(false)
      const copy = () => {
        const text = `${selected.scope} · ${selected.file}`
        if (navigator.clipboard?.writeText !== undefined) {
          navigator.clipboard.writeText(text).then(() => setCopied(true)).catch(() => {})
        }
      }
      return h(
        'div',
        { className: 'dm-backdrop', onClick: onClose },
        h(
          'aside',
          { className: 'dm-drawer', onClick: (event) => event.stopPropagation() },
          h(
            'div',
            { className: 'dm-drawer-head' },
            h(
              'div',
              null,
              h('div', { className: 'dm-drawer-title' }, selected.name ?? selected.file),
              h('div', { className: 'dm-drawer-path' }, `${selected.scope} · ${selected.file}`),
            ),
            h(
              'div',
              { className: 'dm-drawer-actions' },
              h('button', { className: 'dm-btn', type: 'button', onClick: copy }, copied ? t('copied') : t('copy')),
              h('button', { className: 'dm-btn', type: 'button', onClick: onClose }, t('close')),
            ),
          ),
          h(
            'div',
            { className: 'dm-drawer-body' },
            selected.error === undefined
              ? h('pre', null, selected.loading ? t('loading') : selected.content)
              : h('div', { className: 'dm-error' }, selected.error),
          ),
        ),
      )
    }

    const PALETTE = ['#60a5fa', '#a78bfa', '#34d399', '#f472b6', '#fbbf24', '#22d3ee', '#fb7185', '#4ade80']
    const SCOPE_COLORS = ['#60a5fa', '#a78bfa', '#34d399', '#f472b6']

    function colorOf(key) {
      let hash = 0
      for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 997
      return PALETTE[hash % PALETTE.length]
    }

    function MiniKpi({ label, value, tone }) {
      return h(
        'div',
        { className: 'dm-mini' },
        h('span', { className: 'dm-mini-label' }, label),
        h('span', { className: 'dm-mini-value', style: tone === undefined ? undefined : { color: tone } }, value),
      )
    }

    function Network({ scopes, projects, scopeFilter, projectFilter, onPick, t }) {
      return h(
        'div',
        { className: 'dm-net' },
        scopes.map((scope, index) => {
          const color = SCOPE_COLORS[index % SCOPE_COLORS.length]
          const list = projects.filter((project) => project.scope === scope.id)
          const height = Math.max(24, list.length * 58)
          return h(
            'div',
            { key: scope.id, className: 'dm-net-col' },
            h(
              'button',
              {
                type: 'button',
                className: 'dm-net-scope',
                'data-active': String(scopeFilter === scope.id && projectFilter === null),
                style: { '--tone': color },
                onClick: () => onPick(scope.id, null),
              },
              h('span', { className: 'dm-net-avatar' }, scope.id.slice(0, 1).toUpperCase()),
              h(
                'span',
                { className: 'dm-net-body' },
                h('span', { className: 'dm-net-name' }, scope.id),
                h('span', { className: 'dm-net-meta' }, `${scope.entries} ${t('kpiEntries')} · ${scope.projects} ${t('kpiProjects')}`),
              ),
              h('span', { className: 'dm-net-count' }, String(scope.entries)),
              h(
                'span',
                { className: 'dm-typebar' },
                TYPES.map((type) =>
                  h('span', {
                    key: type,
                    style: {
                      width: `${((scope.byType[type] ?? 0) / Math.max(1, scope.entries)) * 100}%`,
                      background: TYPE_COLORS[type],
                    },
                  }),
                ),
              ),
            ),
            list.length === 0
              ? h('div', { className: 'dm-net-empty' }, '—')
              : h(
                  'div',
                  { className: 'dm-net-children' },
                  h(
                    'svg',
                    { className: 'dm-net-lines', width: 26, height, viewBox: `0 0 26 ${height}`, 'aria-hidden': true },
                    h('path', { d: `M13 0 V${height}`, stroke: color, strokeWidth: 1.5, fill: 'none', opacity: 0.35 }),
                    list.map((project, i) =>
                      h('path', {
                        key: project.key,
                        d: `M13 ${i * 58 + 29} C 19 ${i * 58 + 29}, 22 ${i * 58 + 29}, 26 ${i * 58 + 29}`,
                        stroke: colorOf(`${project.scope}:${project.key}`),
                        strokeWidth: 1.5,
                        fill: 'none',
                        opacity: 0.6,
                      }),
                    ),
                  ),
                  list.map((project) =>
                    h(
                      'button',
                      {
                        key: project.key,
                        type: 'button',
                        className: 'dm-net-project',
                        'data-active': String(scopeFilter === project.scope && projectFilter === project.key),
                        style: { '--tone': colorOf(`${project.scope}:${project.key}`) },
                        onClick: () => onPick(project.scope, project.key),
                      },
                      h('span', { className: 'dm-net-dot' }),
                      h('span', { className: 'dm-net-project-name' }, project.key),
                      h('span', { className: 'dm-net-project-count' }, String(project.count)),
                    ),
                  ),
                ),
          )
        }),
      )
    }

    function Swimlane({ scopes, t }) {
      const activityOf = (scope) => (Array.isArray(scope.activity) ? scope.activity : [])
      const max = Math.max(1, ...scopes.flatMap((scope) => activityOf(scope).map((day) => day.count)))
      const dates = activityOf(scopes[0] ?? {})
      return h(
        'div',
        { className: 'dm-swim' },
        h(
          'div',
          { className: 'dm-swim-axis' },
          h('span', { className: 'dm-swim-axis-label' }, ''),
          h(
            'div',
            { className: 'dm-swim-axis-cells' },
            dates.map((day, index) =>
              index % 3 === 0 ? h('span', { key: day.date }, day.date.slice(5)) : h('span', { key: day.date }, ''),
            ),
          ),
        ),
        scopes.map((scope, scopeIndex) => {
          const color = SCOPE_COLORS[scopeIndex % SCOPE_COLORS.length]
          return h(
            'div',
            { key: scope.id, className: 'dm-swim-row' },
            h('span', { className: 'dm-swim-label' }, h('i', { style: { background: color } }), scope.id),
            h(
              'div',
              { className: 'dm-swim-cells' },
              activityOf(scope).map((day) =>
                h(
                  'span',
                  { key: day.date, className: 'dm-swim-cell', title: `${day.date} · ${day.count}` },
                  h('i', {
                    style: {
                      height: `${Math.max(2, Math.round((day.count / max) * 26))}px`,
                      background: color,
                      opacity: day.count === 0 ? 0.15 : 0.9,
                    },
                  }),
                ),
              ),
            ),
            h('span', { className: 'dm-swim-total' }, String(activityOf(scope).reduce((sum, day) => sum + day.count, 0))),
          )
        }),
      )
    }

    function Recent({ entries, onOpen, t }) {
      if (entries.length === 0) return h('div', { className: 'dm-empty' }, t('empty'))
      return h(
        'div',
        { className: 'dm-recent' },
        entries.map((entry) =>
          h(
            'button',
            {
              key: `${entry.scope}:${entry.file}`,
              type: 'button',
              className: 'dm-recent-row',
              onClick: () => onOpen(entry),
            },
            h('i', { className: 'dm-recent-tone', style: { background: colorOf(`${entry.scope}:${entry.project ?? ''}`) } }),
            h(
              'span',
              { className: 'dm-recent-body' },
              h('span', { className: 'dm-recent-name' }, entry.name),
              h('span', { className: 'dm-recent-desc' }, entry.description),
            ),
            h('span', { className: 'dm-recent-time' }, fmtDate(entry.updated)),
          ),
        ),
      )
    }

    function MemoryPage({ t }) {
      const [data, setData] = useState(null)
      const [error, setError] = useState('')
      const [loading, setLoading] = useState(true)
      const [queryText, setQueryText] = useState('')
      const [results, setResults] = useState(null)
      const [scopeFilter, setScopeFilter] = useState(null)
      const [projectFilter, setProjectFilter] = useState(null)
      const [typeFilter, setTypeFilter] = useState(null)
      const [selected, setSelected] = useState(null)

      const load = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          setData(await query({ action: 'overview' }))
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setLoading(false)
        }
      }, [])

      useEffect(() => {
        void load()
      }, [load])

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

      const openEntry = useCallback(async (entry) => {
        setSelected({ scope: entry.scope, file: entry.file, name: entry.name, content: '', loading: true })
        try {
          const value = await query({ action: 'read', scope: entry.scope, file: entry.file })
          setSelected({ scope: entry.scope, file: entry.file, name: entry.name, content: value.content, loading: false })
        } catch (cause) {
          setSelected({ scope: entry.scope, file: entry.file, name: entry.name, content: '', loading: false, error: String(cause?.message ?? cause) })
        }
      }, [])

      const entries = useMemo(() => {
        if (data === null) return []
        return data.entries.filter(
          (entry) =>
            (scopeFilter === null || entry.scope === scopeFilter) &&
            (projectFilter === null || entry.project === projectFilter) &&
            (typeFilter === null || entry.type === typeFilter),
        )
      }, [data, scopeFilter, projectFilter, typeFilter])

      const scopes = data?.byScope ?? []
      const total = data?.total
      const pick = (scope, project) => {
        setScopeFilter(scope)
        setProjectFilter(project)
      }

      return h(
        'div',
        { className: 'dm-page' },
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h(
          'div',
          { className: 'dm-wrap' },
          h(
            'header',
            { className: 'dm-hero-main' },
            h(
              'div',
              { className: 'dm-hero-left' },
              h('div', { className: 'dm-eyebrow' }, 'MEMORY STORE'),
              h('div', { className: 'dm-title' }, t('title')),
              data === null ? null : h('div', { className: 'dm-root' }, data.root),
            ),
            data === null
              ? null
              : h(
                  'div',
                  { className: 'dm-hero-kpis' },
                  h(MiniKpi, { label: t('kpiEntries'), value: String(total.entries) }),
                  h(MiniKpi, { label: t('kpiProjects'), value: String(total.projects) }),
                  h(MiniKpi, { label: t('kpiAdded'), value: String(total.added7), tone: '#34d399' }),
                  h(MiniKpi, { label: t('kpiBytes'), value: fmtBytes(total.bytes), tone: '#a78bfa' }),
                ),
            h(
              'div',
              { className: 'dm-hero-actions' },
              h('input', {
                className: 'dm-search',
                value: queryText,
                placeholder: t('search'),
                onChange: (event) => setQueryText(event.target.value),
              }),
              h('button', { className: 'dm-btn', type: 'button', onClick: load }, t('refresh')),
            ),
          ),
          error === '' ? null : h('div', { className: 'dm-error' }, `${t('failed')} ${error}`),
          total === undefined
            ? h('div', { className: 'dm-empty' }, loading ? t('loading') : t('empty'))
            : h(
                React.Fragment,
                null,
                h(
                  'div',
                  { className: 'dm-bento' },
                  h(
                    'div',
                    { className: 'dm-card dm-network-card' },
                    h(
                      'div',
                      { className: 'dm-card-head' },
                      h('div', { className: 'dm-card-title' }, t('network')),
                      h(
                        'div',
                        { className: 'dm-pills' },
                        h('span', { className: 'dm-pill' }, `${scopes.length} ${t('kpiScopes')}`),
                        h('span', { className: 'dm-pill' }, `${total.projects} ${t('kpiProjects')}`),
                        h('span', { className: 'dm-pill' }, `${total.entries} ${t('kpiEntries')}`),
                      ),
                    ),
                    h(Network, {
                      scopes,
                      projects: data.projects,
                      scopeFilter,
                      projectFilter,
                      onPick: pick,
                      t,
                    }),
                  ),
                  h(
                    'div',
                    { className: 'dm-bento-right' },
                    h(
                      'div',
                      { className: 'dm-card' },
                      h(
                        'div',
                        { className: 'dm-card-head' },
                        h('div', { className: 'dm-card-title' }, t('swimlane')),
                        h('div', { className: 'dm-muted' }, t('last14')),
                      ),
                      h(Swimlane, { scopes, t }),
                    ),
                    h(
                      'div',
                      { className: 'dm-card dm-recent-card' },
                      h(
                        'div',
                        { className: 'dm-card-head' },
                        h('div', { className: 'dm-card-title' }, t('recent')),
                        h('div', { className: 'dm-muted' }, `${data.recent.length}`),
                      ),
                      h(Recent, { entries: data.recent.slice(0, 7), onOpen: openEntry, t }),
                    ),
                  ),
                ),
                h(Health, { health: data.health, t }),
                h(
                  'div',
                  { className: 'dm-card dm-list' },
                  h(
                    'div',
                    { className: 'dm-list-head' },
                    h('div', { className: 'dm-list-title' }, queryText.trim() === '' ? t('entriesTitle') : t('results')),
                    h(
                      'button',
                      { type: 'button', className: 'dm-chip', 'data-active': String(scopeFilter === null), onClick: () => pick(null, null) },
                      t('allScopes'),
                    ),
                    scopes.map((scope) =>
                      h(
                        'button',
                        {
                          key: scope.id,
                          type: 'button',
                          className: 'dm-chip',
                          'data-active': String(scopeFilter === scope.id),
                          onClick: () => pick(scope.id, null),
                        },
                        scope.id,
                      ),
                    ),
                    projectFilter === null
                      ? null
                      : h(
                          'button',
                          { type: 'button', className: 'dm-chip', 'data-active': 'true', onClick: () => setProjectFilter(null) },
                          `${projectFilter} ×`,
                        ),
                    h(
                      'button',
                      { type: 'button', className: 'dm-chip', 'data-active': String(typeFilter === null), onClick: () => setTypeFilter(null) },
                      t('allTypes'),
                    ),
                    TYPES.map((type) =>
                      h(
                        'button',
                        {
                          key: type,
                          type: 'button',
                          className: 'dm-chip',
                          'data-active': String(typeFilter === type),
                          onClick: () => setTypeFilter(type),
                        },
                        typeLabel(t, type),
                      ),
                    ),
                  ),
                  queryText.trim() !== ''
                    ? results === null
                      ? h('div', { className: 'dm-empty' }, t('loading'))
                      : results.length === 0
                        ? h('div', { className: 'dm-empty' }, t('noResults'))
                        : results.map((result) =>
                            h(
                              'button',
                              {
                                key: `${result.scope}:${result.file}`,
                                type: 'button',
                                className: 'dm-result',
                                onClick: () =>
                                  openEntry({ scope: result.scope, file: result.file, name: result.file.split('/').pop() }),
                              },
                              h('div', { className: 'dm-result-file' }, `${result.scope} · ${result.file}`),
                              result.matches.map((match) =>
                                h('div', { key: match.line, className: 'dm-result-line' }, `${match.line} · ${match.text}`),
                              ),
                            ),
                          )
                    : h(
                        'table',
                        { className: 'dm-table' },
                        h(
                          'thead',
                          null,
                          h(
                            'tr',
                            null,
                            h('th', null, t('name')),
                            h('th', null, t('location')),
                            h('th', null, t('type')),
                            h('th', null, t('updated')),
                            h('th', null, t('size')),
                          ),
                        ),
                        h(
                          'tbody',
                          null,
                          entries.length === 0
                            ? h('tr', null, h('td', { colSpan: 5, className: 'dm-empty' }, t('empty')))
                            : entries.slice(0, 100).map((entry) =>
                                h(
                                  'tr',
                                  { key: `${entry.scope}:${entry.file}`, onClick: () => openEntry(entry) },
                                  h(
                                    'td',
                                    null,
                                    h('div', { className: 'dm-name' }, entry.name),
                                    h('div', { className: 'dm-desc' }, entry.description),
                                  ),
                                  h('td', { className: 'dm-muted' }, entry.project === null ? entry.scope : `${entry.scope}/${entry.project}`),
                                  h(
                                    'td',
                                    null,
                                    h(
                                      'span',
                                      { className: 'dm-type' },
                                      h('i', { style: { background: TYPE_COLORS[entry.type] ?? TYPE_COLORS.reference } }),
                                      typeLabel(t, TYPES.includes(entry.type) ? entry.type : 'reference'),
                                    ),
                                  ),
                                  h('td', { className: 'dm-muted' }, fmtDate(entry.updated)),
                                  h('td', { className: 'dm-muted' }, fmtBytes(entry.bytes)),
                                ),
                              ),
                        ),
                      ),
                  queryText.trim() === '' && entries.length > 100
                    ? h('div', { className: 'dm-empty' }, t('truncated').replace('{n}', String(entries.length)))
                    : null,
                ),
              ),
        ),
        selected === null ? null : h(Drawer, { selected, t, onClose: () => setSelected(null) }),
      )
    }

    const TOOL_BADGE = {
      memory_context: 'context',
      memory_search: 'sessionSearch',
      memory_write: 'write',
      memory_forget: 'forget',
    }

    function callSummary(call, t) {
      if (call.name === 'memory_search' || call.name === 'memory_forget') return String(call.args.query ?? '')
      if (call.name === 'memory_write') return String(call.args.name ?? call.args.description ?? '')
      return t(TOOL_BADGE[call.name] ?? 'sessionCalls')
    }

    const TOOL_COLORS = {
      memory_context: 'var(--dsw-alias-brand-primary)',
      memory_search: 'var(--dsw-alias-state-success-primary)',
      memory_write: 'var(--dsw-alias-state-warn-primary)',
      memory_forget: 'var(--dsw-alias-state-error-primary)',
    }

    function toolLabel(t, name) {
      return t(TOOL_BADGE[name] ?? 'sessionCalls')
    }

    function MetaBar({ value, cap, tone }) {
      const pct = Math.max(2, Math.min(100, cap === 0 ? 0 : Math.round((value / cap) * 100)))
      return h(
        'div',
        { className: 'dm-bar' },
        h('span', {
          style: {
            width: `${pct}%`,
            background: tone === 'warn' ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-brand-primary)',
          },
        }),
      )
    }

    function escapeRegExp(text) {
      return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }

    function highlight(text, query) {
      const terms = String(query ?? '')
        .split('|')
        .map((term) => term.trim())
        .filter((term) => term !== '')
      if (terms.length === 0) return text
      let regex
      try {
        regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')
      } catch {
        return text
      }
      return String(text)
        .split(regex)
        .map((part, index) => {
          const lower = part.toLowerCase()
          const hit = terms.some((term) => lower === term.toLowerCase())
          return hit ? h('mark', { key: index, className: 'dm-hl' }, part) : part
        })
    }

    function pretty(value) {
      if (value === null || value === undefined) return '—'
      if (typeof value === 'string') return value
      return JSON.stringify(value, null, 2)
    }

    function Pipeline({ nodes }) {
      return h(
        'div',
        { className: 'dm-pipeline' },
        nodes.map((node, index) =>
          h(
            React.Fragment,
            { key: node.label },
            index === 0 ? null : h('span', { className: 'dm-pipe-arrow' }, '→'),
            h(
              'div',
              { className: 'dm-pipe-node', style: { '--tone': node.tone ?? 'var(--dsw-alias-brand-primary)' } },
              h('span', { className: 'dm-pipe-label' }, node.label),
              h('span', { className: 'dm-pipe-value' }, node.value),
              node.sub === undefined ? null : h('span', { className: 'dm-pipe-sub' }, node.sub),
            ),
          ),
        ),
      )
    }

    function Metric({ label, value, tone }) {
      return h(
        'div',
        { className: 'dm-metric' },
        h('b', { style: tone === undefined ? undefined : { color: tone } }, value),
        h('span', null, label),
      )
    }

    function CallDrawer({ call, t, onClose }) {
      const meta = call.meta ?? {}
      const raw = call.result?.text ?? ''
      const tone = TOOL_COLORS[call.name]
      const status = call.result === null ? t('sessionPending') : call.result.isError ? t('statusError') : t('statusOk')
      const tabs = [{ id: 'overview', label: t('overview') }, { id: 'params', label: t('params') }]
      if (call.name === 'memory_search') tabs.push({ id: 'recall', label: t('recall') })
      tabs.push({ id: 'raw', label: t('raw') })
      const [tab, setTab] = useState('overview')
      const [copied, setCopied] = useState('')
      const [showJson, setShowJson] = useState(false)

      useEffect(() => {
        setTab('overview')
        setCopied('')
        setShowJson(false)
      }, [call.id])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [onClose])

      const copy = (key, value) => {
        if (navigator.clipboard?.writeText === undefined) return
        navigator.clipboard.writeText(value).then(() => {
          setCopied(key)
          setTimeout(() => setCopied(''), 1500)
        }).catch(() => {})
      }

      const json = JSON.stringify(call.args, null, 2)
      const query = String(call.args.query ?? '')
      const hits = meta.hits ?? []
      const groups = new Map()
      for (const hit of hits) {
        const key = `${hit.scope}:${hit.file}`
        const group = groups.get(key) ?? { scope: hit.scope, file: hit.file, hits: [] }
        group.hits.push(hit)
        groups.set(key, group)
      }

      let overview
      if (call.name === 'memory_search') {
        overview = h(
          React.Fragment,
          null,
          h(Pipeline, {
            nodes: [
              { label: t('query'), value: query === '' ? '—' : query, sub: `limit ${call.args.limit ?? '—'}` },
              {
                label: t('searchedScopes'),
                value: (meta.searchedScopes ?? meta.scopes ?? []).join(' + ') || '—',
                sub: `${meta.files ?? 0} ${t('files')}`,
              },
              { label: t('recall'), value: `${hits.length} ${t('hits')}`, sub: `${meta.files ?? 0} ${t('files')}`, tone: TOOL_COLORS.memory_search },
              {
                label: t('truncation'),
                value: meta.cap === undefined ? `${meta.chars ?? 0} ${t('chars')}` : `${meta.chars ?? 0} / ${meta.cap} ${t('chars')}`,
                sub: meta.truncated === true ? t('truncatedBadge') : t('complete'),
                tone: meta.truncated === true ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-state-success-primary)',
              },
            ],
          }),
          h(
            'div',
            { className: 'dm-metrics' },
            h(Metric, { label: t('hits'), value: String(hits.length), tone: TOOL_COLORS.memory_search }),
            h(Metric, { label: t('files'), value: String(meta.files ?? 0) }),
            h(Metric, { label: t('chars'), value: String(meta.chars ?? 0) }),
            h(Metric, { label: t('truncatedCalls'), value: String(meta.truncated === true ? 1 : 0), tone: meta.truncated === true ? 'var(--dsw-alias-state-warn-primary)' : undefined }),
          ),
          h(
            'div',
            { className: 'dm-section-head' },
            h('span', null, t('topHits')),
            hits.length <= 3
              ? null
              : h('button', { type: 'button', className: 'dm-link', onClick: () => setTab('recall') }, `${t('viewAll')} (${hits.length})`),
          ),
          hits.length === 0
            ? h('div', { className: 'dm-empty' }, t('noMatch'))
            : hits.slice(0, 3).map((hit, index) =>
                h(
                  'div',
                  { key: `${hit.file}:${hit.line}:${index}`, className: 'dm-hit-card' },
                  h('div', { className: 'dm-hit-file' }, `[${hit.scope}] ${hit.file}:${hit.line}`),
                  h('div', { className: 'dm-hit-text' }, highlight(hit.text, query)),
                ),
              ),
        )
      } else if (call.name === 'memory_context') {
        overview = h(
          React.Fragment,
          null,
          h(Pipeline, {
            nodes: [
              { label: t('searchedScopes'), value: (meta.scopes ?? []).join(' + ') || '—' },
              { label: t('project'), value: meta.project === '' ? '—' : String(meta.project ?? '—') },
              { label: t('index'), value: String(meta.indexes ?? 0), sub: 'sections' },
              { label: t('truncation'), value: `${meta.chars ?? 0} / ${meta.cap ?? 0}`, sub: meta.truncated === true ? t('truncatedBadge') : t('complete') },
            ],
          }),
        )
      } else if (call.name === 'memory_write') {
        overview = h(
          React.Fragment,
          null,
          h(Pipeline, {
            nodes: [
              { label: t('name'), value: String(call.args.name ?? '—'), sub: String(call.args.type ?? 'reference') },
              { label: t('location'), value: String(call.args.project ?? call.args.common === true ? 'common' : '—') },
              { label: t('chars'), value: String(meta.contentChars ?? 0), sub: t('written') },
            ],
          }),
          h('pre', { className: 'dm-json dm-json-tight' }, meta.contentPreview ?? ''),
        )
      } else {
        overview = h(
          React.Fragment,
          null,
          h(Pipeline, {
            nodes: [
              { label: t('query'), value: String(call.args.query ?? '—'), sub: call.args.confirm === true ? 'confirm' : 'list' },
              { label: t('deleted'), value: String((meta.deleted ?? []).length), sub: `${meta.found ?? 0} found` },
            ],
          }),
          h('pre', { className: 'dm-json dm-json-tight' }, (meta.deleted ?? []).join('\n')),
        )
      }

      let body
      if (tab === 'overview') {
        body = h('div', { className: 'dm-tab-body' }, overview)
      } else if (tab === 'params') {
        const entries = Object.entries(call.args)
        body = h(
          'div',
          { className: 'dm-tab-body' },
          h(
            'div',
            { className: 'dm-section-head' },
            h('span', null, t('params')),
            h(
              'button',
              { type: 'button', className: 'dm-link', onClick: () => setShowJson((value) => !value) },
              showJson ? t('formView') : t('jsonView'),
            ),
            h('button', { type: 'button', className: 'dm-link', onClick: () => copy('params', json) }, copied === 'params' ? t('copied') : t('copy')),
          ),
          showJson
            ? h('pre', { className: 'dm-json' }, json)
            : h(
                'div',
                { className: 'dm-kv' },
                entries.map(([key, value]) =>
                  h(
                    'div',
                    { key, className: 'dm-kv-row' },
                    h('span', { className: 'dm-kv-key' }, key),
                    key === 'contentPreview'
                      ? h('pre', { className: 'dm-json dm-json-tight' }, String(value))
                      : h('span', { className: 'dm-kv-value' }, pretty(value)),
                  ),
                ),
              ),
        )
      } else if (tab === 'recall') {
        body = h(
          'div',
          { className: 'dm-tab-body' },
          h(
            'div',
            { className: 'dm-section-head' },
            h('span', null, `${t('recall')} · ${hits.length} ${t('hits')}`),
            h('button', { type: 'button', className: 'dm-link', onClick: () => copy('recall', hits.map((hit) => `[${hit.scope}] ${hit.file}:${hit.line} — ${hit.text}`).join('\n')) }, copied === 'recall' ? t('copied') : t('copy')),
          ),
          groups.size === 0
            ? h('div', { className: 'dm-empty' }, t('noMatch'))
            : [...groups.values()].map((group) =>
                h(
                  'div',
                  { key: `${group.scope}:${group.file}`, className: 'dm-hit-group' },
                  h(
                    'div',
                    { className: 'dm-hit-group-head' },
                    h('span', { className: 'dm-pill' }, group.scope),
                    h('span', { className: 'dm-hit-group-file' }, group.file),
                    h('span', { className: 'dm-muted' }, `${group.hits.length}`),
                  ),
                  group.hits.map((hit) =>
                    h(
                      'div',
                      { key: hit.line, className: 'dm-hit-line' },
                      h('span', { className: 'dm-hit-ln' }, String(hit.line)),
                      h('span', { className: 'dm-hit-text' }, highlight(hit.text, query)),
                    ),
                  ),
                ),
              ),
        )
      } else {
        body = h(
          'div',
          { className: 'dm-tab-body' },
          h(
            'div',
            { className: 'dm-section-head' },
            h('span', null, `${t('raw')} · ${raw.length} ${t('chars')}`),
            meta.truncated === true ? h('span', { className: 'dm-pill dm-pill-warn' }, t('truncatedBadge')) : null,
            h('button', { type: 'button', className: 'dm-link', onClick: () => copy('raw', raw) }, copied === 'raw' ? t('copied') : t('copy')),
          ),
          h('pre', { className: 'dm-json dm-raw' }, raw === '' ? t('sessionPending') : raw),
        )
      }

      return h(
        'div',
        { className: 'dm-backdrop', onClick: onClose },
        h(
          'aside',
          { className: 'dm-drawer dm-drawer-wide dm-drawer-detail', onClick: (event) => event.stopPropagation(), style: { '--tone': tone } },
          h(
            'div',
            { className: 'dm-detail-head' },
            h('span', { className: 'dm-detail-icon' }, h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8 }, h('circle', { cx: 11, cy: 11, r: 6 }), h('path', { d: 'M16 16l4 4' }))),
            h(
              'div',
              { className: 'dm-detail-titlebox' },
              h('div', { className: 'dm-detail-title' }, toolLabel(t, call.name)),
              h('div', { className: 'dm-detail-sub' }, `${clock(call.time)} · T${call.turn} / S${call.step}`),
            ),
            h('span', { className: call.result?.isError === true ? 'dm-status dm-status-err' : 'dm-status' }, status),
            h('button', { type: 'button', className: 'dm-btn', onClick: onClose }, t('close')),
          ),
          h(
            'div',
            { className: 'dm-detail-tabs' },
            tabs.map((item) =>
              h(
                'button',
                {
                  key: item.id,
                  type: 'button',
                  className: 'dm-tab',
                  'data-active': String(tab === item.id),
                  onClick: () => setTab(item.id),
                },
                item.label,
              ),
            ),
          ),
          h('div', { className: 'dm-drawer-body' }, body),
        ),
      )
    }

    function Ring({ value, cap, color, t }) {
      const percent = Math.max(0, Math.min(100, cap === 0 ? 0 : Math.round((value / cap) * 100)))
      const radius = 36
      const circumference = 2 * Math.PI * radius
      return h(
        'div',
        { className: 'dm-ring' },
        h(
          'svg',
          { viewBox: '0 0 96 96', role: 'img' },
          h('circle', { cx: 48, cy: 48, r: radius, fill: 'none', stroke: 'var(--dsw-alias-bg-layer-2)', strokeWidth: 8 }),
          h('circle', {
            cx: 48,
            cy: 48,
            r: radius,
            fill: 'none',
            stroke: color,
            strokeWidth: 8,
            strokeLinecap: 'round',
            strokeDasharray: `${(percent / 100) * circumference} ${circumference}`,
            transform: 'rotate(-90 48 48)',
          }),
          h('text', { className: 'dm-ring-value', x: 48, y: 50, textAnchor: 'middle' }, `${percent}%`),
          h('text', { className: 'dm-ring-label', x: 48, y: 64, textAnchor: 'middle' }, t('usage')),
        ),
      )
    }

    function ToolMix({ counts, t }) {
      const rows = [
        ['memory_context', counts.context],
        ['memory_search', counts.search],
        ['memory_write', counts.write],
        ['memory_forget', counts.forget],
      ]
      return h(
        'div',
        { className: 'dm-toolmix' },
        h(
          'div',
          { className: 'dm-stack dm-stack-tall' },
          rows.map(([name, value]) =>
            value === 0
              ? null
              : h('span', {
                  key: name,
                  style: { width: `${(value / Math.max(1, counts.total)) * 100}%`, background: TOOL_COLORS[name] },
                }),
          ),
        ),
        h(
          'div',
          { className: 'dm-type-list' },
          rows.map(([name, value]) =>
            h(
              'div',
              { key: name, className: 'dm-type-row' },
              h('i', { style: { background: TOOL_COLORS[name] } }),
              h('span', null, toolLabel(t, name)),
              h('b', null, String(value)),
            ),
          ),
        ),
      )
    }

    function CallCard({ call, t, onOpen }) {
      const meta = call.meta ?? {}
      const result = call.result === null ? t('sessionPending') : call.result.text.split('\n')[0]
      return h(
        'button',
        {
          type: 'button',
          className: 'dm-call-card',
          style: { '--tone': TOOL_COLORS[call.name] },
          onClick: () => onOpen(call),
        },
        h('span', { className: 'dm-call-dot' }),
        h(
          'span',
          { className: 'dm-call-body' },
          h(
            'span',
            { className: 'dm-call-top' },
            h('span', { className: 'dm-call-tool' }, toolLabel(t, call.name)),
            h('span', { className: 'dm-call-summary' }, callSummary(call, t)),
            h('span', { className: 'dm-call-time' }, clock(call.time)),
          ),
          h(
            'span',
            { className: 'dm-call-chips' },
            h('span', { className: 'dm-pill' }, `T${call.turn} / S${call.step}`),
            meta.hits === undefined ? null : h('span', { className: 'dm-pill' }, `${meta.hits.length} ${t('hits')}`),
            meta.files === undefined ? null : h('span', { className: 'dm-pill' }, `${meta.files} ${t('files')}`),
            meta.chars === undefined ? null : h('span', { className: 'dm-pill' }, `${meta.chars} ${t('chars')}`),
            meta.truncated === true ? h('span', { className: 'dm-pill dm-pill-warn' }, t('truncatedBadge')) : null,
          ),
          h('span', { className: call.result?.isError === true ? 'dm-call-snippet dm-err' : 'dm-call-snippet' }, result),
        ),
        h('span', { className: 'dm-call-chevron' }, '›'),
      )
    }

    function SessionMemoryPage({ sessionId, t }) {
      const [data, setData] = useState(null)
      const [error, setError] = useState('')
      const [loading, setLoading] = useState(true)
      const [selected, setSelected] = useState(null)
      const [detail, setDetail] = useState(null)

      const load = useCallback(async (silent = false) => {
        if (typeof sessionId !== 'string' || sessionId === '') {
          setError('missing session id')
          setLoading(false)
          return
        }
        if (silent !== true) setLoading(true)
        setError('')
        try {
          setData(await query({ action: 'session', sessionId }))
        } catch (cause) {
          setError(String(cause?.message ?? cause))
        } finally {
          setLoading(false)
        }
      }, [sessionId])

      useEffect(() => {
        void load()
      }, [load])

      useEffect(() => {
        const timer = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState === 'visible') void load(true)
        }, 5000)
        return () => clearInterval(timer)
      }, [load])

      const openWrite = useCallback(async (write) => {
        if (write.scope === undefined || write.relative === undefined) return
        const base = { scope: write.scope, file: write.relative, name: write.name, content: '', loading: true }
        setSelected(base)
        try {
          const value = await query({ action: 'read', scope: write.scope, file: write.relative })
          setSelected({ ...base, content: value.content, loading: false })
        } catch (cause) {
          setSelected({ ...base, loading: false, error: String(cause?.message ?? cause) })
        }
      }, [])

      const counts = data?.counts ?? { total: 0, context: 0, search: 0, write: 0, forget: 0 }
      const calls = data?.calls ?? []
      const writes = data?.writes ?? []
      const injection = data?.injection
      const shortId = typeof sessionId === 'string' ? sessionId.slice(-8) : '—'

      const turns = useMemo(() => {
        const result = []
        for (const call of calls) {
          const last = result[result.length - 1]
          if (last === undefined || last.turn !== call.turn) result.push({ turn: call.turn, calls: [call] })
          else last.calls.push(call)
        }
        return result
      }, [calls])

      const recap = useMemo(() => {
        const searches = calls.filter((call) => call.name === 'memory_search' && call.meta !== undefined)
        const hits = searches.reduce((sum, call) => sum + (call.meta.hits?.length ?? 0), 0)
        const files = new Set(searches.flatMap((call) => (call.meta.hits ?? []).map((hit) => hit.file))).size
        const chars = searches.reduce((sum, call) => sum + (call.meta.chars ?? 0), 0)
        const truncated = searches.filter((call) => call.meta.truncated === true).length
        return { searches: searches.length, hits, files, avg: searches.length === 0 ? 0 : Math.round(chars / searches.length), truncated }
      }, [calls])

      return h(
        'div',
        { className: 'dm-page' },
        h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
        h(
          'div',
          { className: 'dm-wrap' },
          h(
            'header',
            { className: 'dm-hero-main dm-session-hero' },
            h(
              'div',
              { className: 'dm-hero-left' },
              h('div', { className: 'dm-eyebrow' }, 'SESSION MEMORY'),
              h('div', { className: 'dm-title' }, t('sessionTab')),
              h('div', { className: 'dm-root' }, `${shortId} · ${data?.cwd ?? ''}`),
              h(
                'div',
                { className: 'dm-live' },
                h('span', { className: 'dm-live-dot' }),
                t('sessionLive'),
              ),
            ),
            h(
              'div',
              { className: 'dm-hero-kpis dm-call-kpis' },
              h(
                'div',
                { className: 'dm-call-total', title: t('callsHint') },
                h('span', { className: 'dm-mini-label' }, t('sessionCalls')),
                h('span', { className: 'dm-mini-value' }, String(counts.total)),
                h('span', { className: 'dm-mini-sub' }, t('callsHint')),
                h(
                  'div',
                  { className: 'dm-stack dm-stack-mini' },
                  [
                    ['memory_context', counts.context],
                    ['memory_search', counts.search],
                    ['memory_write', counts.write],
                    ['memory_forget', counts.forget],
                  ].map(([name, value]) =>
                    value === 0
                      ? null
                      : h('span', {
                          key: name,
                          style: { width: `${(value / Math.max(1, counts.total)) * 100}%`, background: TOOL_COLORS[name] },
                        }),
                  ),
                ),
              ),
              h(
                'div',
                { className: 'dm-call-children' },
                h('span', { className: 'dm-of' }, t('ofWhich')),
                [
                  ['memory_context', counts.context],
                  ['memory_search', counts.search],
                  ['memory_write', counts.write],
                  ['memory_forget', counts.forget],
                ].map(([name, value]) =>
                  h(
                    'span',
                    { key: name, className: 'dm-call-child', title: toolLabel(t, name) },
                    h('i', { style: { background: TOOL_COLORS[name] } }),
                    h('span', null, toolLabel(t, name)),
                    h('b', null, String(value)),
                  ),
                ),
              ),
            ),
            h('div', { className: 'dm-hero-actions' }, h('button', { className: 'dm-btn', type: 'button', onClick: () => load() }, t('refresh'))),
          ),
          error === '' ? null : h('div', { className: 'dm-error' }, `${t('failed')} ${error}`),
          h(
            'div',
            { className: 'dm-session-bento' },
            h(
              'div',
              { className: 'dm-card dm-rail-card' },
              h(
                'div',
                { className: 'dm-card-head' },
                h('div', { className: 'dm-card-title' }, t('sessionTimeline')),
                h(
                  'div',
                  { className: 'dm-pills' },
                  h('span', { className: 'dm-pill' }, `${turns.length} ${t('turns')}`),
                  h('span', { className: 'dm-pill' }, `${counts.total} ${t('sessionCalls')}`),
                ),
              ),
              calls.length === 0
                ? h('div', { className: 'dm-empty' }, loading ? t('loading') : t('sessionEmptyHint').replace('{id}', shortId))
                : h(
                    'div',
                    { className: 'dm-turns' },
                    turns.map((turn) =>
                      h(
                        'div',
                        { key: turn.turn, className: 'dm-turn' },
                        h(
                          'div',
                          { className: 'dm-turn-head' },
                          h('span', { className: 'dm-turn-badge' }, `T${turn.turn}`),
                          h('span', { className: 'dm-turn-meta' }, `${turn.calls.length} ${t('sessionCalls')}`),
                          h(
                            'span',
                            { className: 'dm-spark' },
                            turn.calls.map((call) =>
                              h('i', {
                                key: call.id,
                                style: {
                                  background: TOOL_COLORS[call.name],
                                  height: `${Math.min(16, 4 + (call.meta?.hits?.length ?? 0))}px`,
                                },
                              }),
                            ),
                          ),
                        ),
                        h(
                          'div',
                          { className: 'dm-rail' },
                          turn.calls.map((call) => h(CallCard, { key: call.id, call, t, onOpen: setDetail })),
                        ),
                      ),
                    ),
                  ),
            ),
            h(
              'div',
              { className: 'dm-session-side' },
              injection === undefined
                ? null
                : h(
                    'div',
                    { className: 'dm-card' },
                    h('div', { className: 'dm-card-title' }, t('sessionInjection')),
                    h(
                      'div',
                      { className: 'dm-side-flex' },
                      h(Ring, {
                        value: injection.chars,
                        cap: injection.budget,
                        color: injection.truncated ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-brand-primary)',
                        t,
                      }),
                      h(
                        'div',
                        { className: 'dm-side-col' },
                        h(
                          'div',
                          { className: 'dm-pills' },
                          injection.scopes.map((scope) => h('span', { key: scope, className: 'dm-pill' }, scope)),
                          injection.project === null ? null : h('span', { className: 'dm-pill' }, `${t('project')} ${injection.project}`),
                        ),
                        h('div', { className: 'dm-scope-meta' }, `${injection.chars} / ${injection.budget} ${t('sessionChars')}`),
                        h('div', { className: 'dm-scope-meta' }, `${injection.profileChars} ${t('chars')} · profile`),
                      ),
                    ),
                  ),
              h(
                'div',
                { className: 'dm-card' },
                h('div', { className: 'dm-card-title' }, t('toolMix')),
                h('div', { className: 'dm-card-sub' }, t('callsHint')),
                h(ToolMix, { counts, t }),
              ),
              h(
                'div',
                { className: 'dm-card' },
                h('div', { className: 'dm-card-title' }, t('recallSummary')),
                h(
                  'div',
                  { className: 'dm-recap-grid' },
                  h('div', { className: 'dm-recap' }, h('b', null, String(recap.searches)), h('span', null, t('sessionSearch'))),
                  h('div', { className: 'dm-recap' }, h('b', null, String(recap.hits)), h('span', null, t('hits'))),
                  h('div', { className: 'dm-recap' }, h('b', null, String(recap.files)), h('span', null, t('files'))),
                  h('div', { className: 'dm-recap' }, h('b', null, String(recap.avg)), h('span', null, t('avgChars'))),
                  h('div', { className: 'dm-recap' }, h('b', null, String(recap.truncated)), h('span', null, t('truncatedCalls'))),
                ),
              ),
            ),
          ),
          h(
            'div',
            { className: 'dm-card dm-list' },
            h('div', { className: 'dm-list-head' }, h('div', { className: 'dm-list-title' }, t('sessionWrites'))),
            writes.length === 0
              ? h('div', { className: 'dm-empty' }, t('sessionNoWrites'))
              : h(
                  'div',
                  { className: 'dm-write-grid' },
                  writes.map((write) =>
                    h(
                      'button',
                      {
                        key: `${write.time}:${write.file}`,
                        type: 'button',
                        className: 'dm-write-card',
                        style: { '--tone': colorOf(`${write.scope ?? ''}:${write.relative ?? write.file}`) },
                        onClick: () => openWrite(write),
                      },
                      h(
                        'div',
                        { className: 'dm-write-top' },
                        h('span', { className: 'dm-write-name' }, write.name === '' ? write.file : write.name),
                        h('span', { className: 'dm-pill' }, write.type),
                        h('span', { className: 'dm-call-time' }, clock(write.time)),
                      ),
                      h('div', { className: 'dm-scope-meta' }, `${write.where} · ${write.updating ? t('updatedEntry') : t('createdEntry')}`),
                      h('div', { className: 'dm-write-desc' }, write.description),
                    ),
                  ),
                ),
          ),
        ),
        detail === null ? null : h(CallDrawer, { call: detail, t, onClose: () => setDetail(null) }),
        selected === null ? null : h(Drawer, { selected, t, onClose: () => setSelected(null) }),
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
              (props) => h(Boundary, null, h(MemoryPage, { ...props, t })),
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
          const disposeSession = ctx.slots.inject('conversation.view', () =>
            ctx.slots.register(
              { name: 'conversation.view', id: 'memory', order: 40, locale: NS, label: () => t('sessionTab') },
              (props) => h(Boundary, null, h(SessionMemoryPage, { ...props, t })),
            ),
          )
          return () => {
            disposeMain()
            disposeIcon()
            disposeSession()
          }
        }, 'dsh-memory: view')
      },
    }
  },
})
