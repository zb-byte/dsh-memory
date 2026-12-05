import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function loadClient() {
  let spec
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { spec = value } } },
    fetch: async () => ({ ok: true, json: async () => ({ ok: true, value: {} }) }),
    setTimeout,
    clearTimeout,
  }
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), sandbox)
  return spec
}

function fakeReact() {
  return {
    createElement: (type, props, ...children) => ({ type, props, children }),
    Fragment: 'Fragment',
    Component: class { constructor(props) { this.props = props } },
    useState: (initial) => [initial, () => {}],
    useEffect: () => {},
    useMemo: (factory) => factory(),
    useCallback: (fn) => fn,
  }
}

test('client 模块用包名注册，并暴露 slots/locale 注入', () => {
  const spec = loadClient()
  assert.equal(spec.id, '@zb-byte/dsh-memory')
  const module = spec.factory((name) => {
    assert.equal(name, 'react')
    return fakeReact()
  })
  assert.equal(Array.from(module.inject).join(','), 'slots,locale')
  assert.equal(typeof module.apply, 'function')
})

test('apply 注册 locale、main 页和侧边栏图标', () => {
  const spec = loadClient()
  const module = spec.factory(() => fakeReact())
  const registrations = []
  const dictionaries = []
  const effects = []
  const ctx = {
    effect(callback) {
      const cleanup = callback()
      effects.push(cleanup)
    },
    locale: {
      register(ns, dicts) {
        dictionaries.push({ ns, dicts })
        return () => {}
      },
      bind() {
        return (key) => key
      },
    },
    slots: {
      inject(name, callback) {
        return callback()
      },
      register(meta, component) {
        registrations.push({ meta, component })
        return () => {}
      },
    },
  }

  module.apply(ctx)

  assert.equal(dictionaries.length, 1)
  assert.equal(dictionaries[0].ns, 'dsh-memory')
  assert.equal(dictionaries[0].dicts.en.title, 'Memory')
  assert.equal(dictionaries[0].dicts.zh.title, '记忆')

  assert.equal(registrations.length, 3)
  const main = registrations.find((item) => item.meta.name === 'main')
  const icon = registrations.find((item) => item.meta.name === 'sidebar.panellist')
  const session = registrations.find((item) => item.meta.name === 'conversation.view')
  assert.equal(session.meta.id, 'memory')
  assert.equal(session.meta.order, 40)
  assert.equal(main.meta.key, 'dsh-memory')
  assert.equal(icon.meta.id, 'dsh-memory')
  assert.equal(icon.meta.order, 20)
  assert.equal(typeof icon.component, 'function')
  assert.equal(effects.length, 2)
  for (const cleanup of effects) assert.equal(typeof cleanup, 'function')

  const element = main.component({ t: (key) => key })
  assert.equal(typeof element.type, 'function')
  const page = element.children[0]
  assert.equal(typeof page.type, 'function')
  const tree = page.type(page.props)
  assert.equal(typeof tree, 'object')

  const shell = session.component({ sessionId: 'session-test', t: (key) => key })
  const sessionPage = shell.children[0]
  const sessionTree = sessionPage.type(sessionPage.props)
  assert.equal(typeof sessionTree, 'object')
})
