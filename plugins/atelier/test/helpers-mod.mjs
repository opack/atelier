// Fake engine of the status band mod (hooks/band.mjs), shared by the tests of the mod.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const modulePath = join(pluginRoot, 'hooks', 'band.mjs')

// Lets pending promises (launches resolved, state writes) settle.
const settle = () => new Promise((resolve) => setImmediate(resolve))

// A fake engine, close to the real one: the module is loaded and registered once; each session has
// its own `$` (project root, launches resolved or rejected by the test, state). Matchers compare
// each key, a list matching one of its values. Draws with a fake `h` into plain nodes.
// `options` are the plugin options the engine hands to `register`.
async function loadModule(options = {}) {
  const hooks = []
  const on = (event, matcherOrHook, maybeHook) => {
    const hasMatcher = typeof matcherOrHook !== 'function'
    hooks.push({ event, matcher: hasMatcher ? matcherOrHook : null, hook: hasMatcher ? maybeHook : matcherOrHook })
  }
  globalThis.h = (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false) })
  const module = await import(`${pathToFileURL(modulePath).href}?instance=${Math.random()}`)
  module.register(on, Object.freeze({ ...options }))
  const matches = (matcher, e) => !matcher || Object.entries(matcher).every(([key, value]) => (Array.isArray(value) ? value.includes(e[key]) : e[key] === value))
  return { hooks, session: (options) => sessionOf(hooks, matches, options) }
}

function sessionOf(hooks, matches, { root = '/projet', cwd = '/projet/worktree-agent', pluginRoot = '/plugin' } = {}) {
  const runs = []
  const state = new Map()
  const $ = {
    plugin: { root: pluginRoot },
    session: { cwd: async () => cwd, root: async () => root },
    process: { run: (argv, init = {}) => new Promise((resolve, reject) => runs.push({ argv, init, resolve, reject })) },
    state: {
      get: async (ref) => ({ value: state.get(`${ref.plugin}/${ref.key}`), version: 0 }),
      set: async (ref, value) => {
        assert.notEqual(value, undefined)
        state.set(`${ref.plugin}/${ref.key}`, value)
        return { isSet: true, version: 1 }
      },
    },
    ui: { resolve: () => ({ Box: 'Box', Text: 'Text' }) },
  }
  const emit = async (event, e = {}, next = async () => 'core') => {
    const found = hooks.filter((entry) => entry.event === event && matches(entry.matcher, e))
    if (!found.length) return next(e)
    return found[0].hook($, e, next)
  }
  const afterTool = (tool) => emit('classic.PostToolUse', { hook_event_name: 'PostToolUse', tool_name: tool, cwd })
  const stored = () => state.get('atelier/band')
  const render = (props = { hasSurvey: false }) => emit('ui.render', { component: 'AbovePrompt', surface: 'terminal', props }, async () => 'beneath')
  // Puts a value in the band state directly, as a refresh would have left it.
  const store = (value) => state.set('atelier/band', value)
  // From now on, every read of the state fails.
  const failStateReads = () => {
    $.state.get = async () => {
      throw new Error('state unavailable')
    }
  }
  // Streams one model response through the `turn.step` hooks, as the engine does. `source` is the list
  // of chunks the engine streams, or an async generator function yielding them (it may change the state
  // or throw midway); `e` completes the step's input (`agentId`). Chunks and input are frozen. Returns
  // the chunks that came out of the chain, its result (the hook's, or the stream's when the hook returns
  // nothing), the stream's own result `below`, and the error the chain ended with.
  const step = async (source, e = {}) => {
    const below = Object.freeze({ turnId: 'turn-1', index: 0, answer: 'réponse', toolUses: [], stopReason: 'end_turn', usage: null })
    const input = Object.freeze({ turnId: 'turn-1', index: 0, model: 'claude-opus-5-5', messageCount: 3, ...e })
    let streamResult
    const beneath = async function* () {
      const chunks = typeof source === 'function' ? source() : source
      for await (const chunk of chunks) yield Object.freeze({ ...chunk })
      streamResult = below
      return below
    }
    const found = hooks.filter((entry) => entry.event === 'turn.step' && matches(entry.matcher, input))
    const stream = found.length ? found[0].hook($, input, () => beneath()) : beneath()
    const chunks = []
    let result
    let error
    try {
      for (;;) {
        const { value, done } = await stream.next()
        if (done) {
          result = value === undefined ? streamResult : value
          break
        }
        chunks.push(value)
      }
    } catch (caught) {
      error = caught
    }
    return { chunks, result, below, error }
  }
  return { runs, emit, afterTool, stored, render, store, failStateReads, step }
}

// One session of a freshly loaded module.
const newSession = async (options) => (await loadModule()).session(options)

export { loadModule, newSession, settle }
