import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const readPluginFile = (relativePath) => readFileSync(join(pluginRoot, relativePath), 'utf8')
const modulePath = join(pluginRoot, 'hooks', 'band.mjs')

// Lines as `atelier status --band` prints them.
const LINES = [
  [{ text: 'atelier', tone: 'strong' }, { text: 'FEAT-35 Lister', tone: 'strong' }, { text: 'tranche 2/5', tone: 'normal' }, { text: 'débrayage', tone: 'warning' }, { text: 'feat/FEAT-35-lister', tone: 'normal' }],
  [{ text: 'Écrire les tests : /atelier:write-tests', tone: 'dim' }],
]
const OTHER_LINES = [[{ text: 'atelier', tone: 'strong' }, { text: 'aucun chantier actif', tone: 'normal' }, { text: 'main', tone: 'normal' }], [{ text: 'Ouvrir un chantier : /atelier:new', tone: 'dim' }]]
const ok = (lines) => ({ exitCode: 0, stdout: `${JSON.stringify(lines)}\n`, stderr: '' })

// Lets pending promises (launches resolved, state writes) settle.
const settle = () => new Promise((resolve) => setImmediate(resolve))

// A fake engine: records the hooks the module registers, the commands it launches (each resolved or
// rejected by the test), and the state it writes; draws with a fake `h` into plain nodes.
async function loadModule({ cwd = '/projet', root = '/plugin' } = {}) {
  const hooks = []
  const on = (event, matcherOrHook, maybeHook) => {
    const hasMatcher = typeof matcherOrHook !== 'function'
    hooks.push({ event, matcher: hasMatcher ? matcherOrHook : null, hook: hasMatcher ? maybeHook : matcherOrHook })
  }
  const runs = []
  const state = new Map()
  const $ = {
    plugin: { root },
    session: { cwd: async () => cwd },
    process: { run: (argv, init = {}) => new Promise((resolve, reject) => runs.push({ argv, init, resolve, reject })) },
    state: {
      get: async (ref) => ({ value: state.get(`${ref.plugin}/${ref.key}`), version: 0 }),
      set: async (ref, value) => {
        state.set(`${ref.plugin}/${ref.key}`, value)
        return { isSet: true, version: 1 }
      },
    },
    ui: { resolve: () => ({ Box: 'Box', Text: 'Text' }) },
  }
  globalThis.h = (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false) })
  const module = await import(`${modulePath}?instance=${Math.random()}`)
  module.register(on, {})
  const matches = (matcher, e) => !matcher || Object.entries(matcher).every(([key, value]) => e[key] === value)
  const emit = async (event, e = {}, next = async () => 'core') => {
    const found = hooks.filter((entry) => entry.event === event && matches(entry.matcher, e))
    if (!found.length) return next(e)
    return found[0].hook($, e, next)
  }
  const stored = () => [...state.values()].at(-1)
  const render = (props = { hasSurvey: false }) => emit('ui.render', { component: 'AbovePrompt', surface: 'terminal', props }, async () => 'beneath')
  return { hooks, runs, emit, stored, render, cwd, root }
}

// The text of a node and its descendants.
const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node) : (node.children ?? []).map(textOf).join(''))
// The Text nodes holding exactly `text`.
const textNodes = (node, text) => {
  if (typeof node !== 'object' || node === null) return []
  const own = node.type === 'Text' && textOf(node) === text ? [node] : []
  return [...own, ...(node.children ?? []).flatMap((child) => textNodes(child, text))]
}

describe('status band mod: declaration', () => {
  it('hooks.json déclare le module sous modules et garde les hooks à l’identique ; plugin.json nomme le contrat [FEAT-44 AC-8]', () => {
    const hooksFile = JSON.parse(readPluginFile('hooks/hooks.json'))
    assert.deepEqual(hooksFile.modules, ['./band.mjs'])
    assert.deepEqual(hooksFile.hooks, {
      PreToolUse: [{ matcher: 'Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-guard', timeout: 10 }] }],
      Stop: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-gate', timeout: 600 }] }],
      SessionStart: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-session-start', timeout: 10 }] }],
    })
    const manifest = JSON.parse(readPluginFile('.claude-plugin/plugin.json'))
    assert.equal(manifest.types, './types/index.d.ts')
    assert.match(readPluginFile('types/index.d.ts'), /interface PluginState\s*\{[\s\S]*\batelier\s*:\s*\{[\s\S]*\bband\s*:/)
  })
})

describe('status band mod: refresh', () => {
  it('lance atelier status --band depuis le dossier de la session à session.start, turn.complete et après les outils qui changent l’état [FEAT-44 AC-9]', async () => {
    const engine = await loadModule({ cwd: '/projet', root: '/plugin' })
    const expected = ['node', '/plugin/bin/atelier', 'status', '--band']
    await engine.emit('session.start')
    await engine.emit('turn.complete')
    for (const tool of ['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']) {
      await engine.emit('tool.call', { tool })
    }
    await settle()
    assert.equal(engine.runs.length, 7)
    for (const run of engine.runs) {
      assert.deepEqual(run.argv, expected)
      assert.equal(run.init.cwd, '/projet')
    }
  })

  it('ne lance rien pour un autre outil [FEAT-44 AC-9]', async () => {
    const engine = await loadModule()
    for (const tool of ['Read', 'Grep', 'Glob', 'WebFetch', 'Agent']) {
      await engine.emit('tool.call', { tool })
    }
    await settle()
    assert.equal(engine.runs.length, 0)
  })

  it('lance après que l’outil a suivi son cours, et rend son résultat sans attendre la commande [FEAT-44 AC-9]', async () => {
    const engine = await loadModule()
    let finishTool
    const toolDone = new Promise((resolve) => { finishTool = resolve })
    const pending = engine.emit('tool.call', { tool: 'Bash' }, () => toolDone)
    await settle()
    assert.equal(engine.runs.length, 0, 'rien n’est lancé avant la fin de l’outil')
    finishTool('résultat de l’outil')
    assert.equal(await pending, 'résultat de l’outil')
    await settle()
    assert.equal(engine.runs.length, 1)
    assert.equal(engine.stored(), undefined, 'la commande n’a pas encore répondu')
    engine.runs[0].resolve(ok(LINES))
    await settle()
    assert.deepEqual(engine.stored(), LINES)
  })

  it('rend le résultat de turn.complete et de session.start sans attendre la commande [FEAT-44 AC-9]', async () => {
    const engine = await loadModule()
    assert.equal(await engine.emit('session.start', {}, async () => 'start'), 'start')
    assert.equal(await engine.emit('turn.complete', {}, async () => 'complete'), 'complete')
    await settle()
    assert.equal(engine.runs.length, 2)
  })
})

describe('status band mod: results', () => {
  it('ne garde que le résultat du dernier lancement [FEAT-44 AC-10]', async () => {
    const engine = await loadModule()
    await engine.emit('tool.call', { tool: 'Bash' })
    await engine.emit('tool.call', { tool: 'Edit' })
    await settle()
    const [first, second] = engine.runs
    second.resolve(ok(OTHER_LINES))
    await settle()
    first.resolve(ok(LINES))
    await settle()
    assert.deepEqual(engine.stored(), OTHER_LINES)
  })

  it('garde le dernier état valide après un échec, une sortie illisible ou un délai dépassé [FEAT-44 AC-10]', async () => {
    const engine = await loadModule()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(LINES))
    await settle()
    const failures = [
      (run) => run.resolve({ exitCode: 1, stdout: '', stderr: 'boom' }),
      (run) => run.resolve({ exitCode: 0, stdout: 'pas du JSON', stderr: '' }),
      (run) => run.resolve({ exitCode: 0, stdout: '{"installed":true}', stderr: '' }),
      (run) => run.reject(new Error('timed out')),
    ]
    for (const fail of failures) {
      await engine.emit('turn.complete')
      await settle()
      fail(engine.runs.at(-1))
      await settle()
      assert.deepEqual(engine.stored(), LINES)
    }
  })

  it('borne chaque lancement à 5 secondes au plus [FEAT-44 AC-10]', async () => {
    const engine = await loadModule()
    await engine.emit('session.start')
    await settle()
    const { timeoutMs } = engine.runs[0].init
    assert.ok(typeof timeoutMs === 'number' && timeoutMs > 0 && timeoutMs <= 5000, String(timeoutMs))
  })
})

describe('status band mod: drawing', () => {
  it('dessine chaque ligne, segments joints par « · », chaque ton traduit en style [FEAT-44 AC-11]', async () => {
    const engine = await loadModule()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(LINES))
    await settle()
    const tree = await engine.render()
    assert.notEqual(tree, 'beneath')
    const drawn = textOf(tree)
    for (const line of LINES) {
      assert.ok(drawn.includes(line.map((segment) => segment.text).join(' · ')), drawn)
    }
    const styleOf = (text) => {
      const [node] = textNodes(tree, text)
      assert.ok(node, `aucun Text pour « ${text} »`)
      return node.props
    }
    assert.equal(styleOf('FEAT-35 Lister').bold, true)
    assert.ok(!styleOf('tranche 2/5').bold && !styleOf('tranche 2/5').dimColor && !styleOf('tranche 2/5').color)
    assert.equal(styleOf('Écrire les tests : /atelier:write-tests').dimColor, true)
    const warning = styleOf('débrayage')
    assert.ok(warning.color && !warning.dimColor, JSON.stringify(warning))
  })

  it('ne dessine rien sans état valide, pour une sortie vide ou pendant une enquête [FEAT-44 AC-11]', async () => {
    const empty = await loadModule()
    assert.equal(await empty.render(), 'beneath')
    const failed = await loadModule()
    await failed.emit('session.start')
    await settle()
    failed.runs[0].resolve({ exitCode: 1, stdout: '', stderr: 'boom' })
    await settle()
    assert.equal(await failed.render(), 'beneath')
    const noAtelier = await loadModule()
    await noAtelier.emit('session.start')
    await settle()
    noAtelier.runs[0].resolve(ok([]))
    await settle()
    assert.equal(await noAtelier.render(), 'beneath')
    const survey = await loadModule()
    await survey.emit('session.start')
    await settle()
    survey.runs[0].resolve(ok(LINES))
    await settle()
    assert.equal(await survey.render({ hasSurvey: true }), 'beneath')
  })

  it('dessine dès le résultat de session.start, sans attendre la fin d’un tour [FEAT-44 AC-12]', async () => {
    const engine = await loadModule()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(LINES))
    await settle()
    const tree = await engine.render()
    assert.notEqual(tree, 'beneath')
    assert.ok(textOf(tree).includes('FEAT-35 Lister'))
  })
})

describe('status band mod: source', () => {
  it('ne contient aucun texte destiné à l’utilisateur ni terme de document de chantier [FEAT-44 AC-13]', () => {
    const source = readPluginFile('hooks/band.mjs')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    const literals = [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((match) => match[1] ?? match[2] ?? match[3])
    assert.ok(literals.length > 0)
    for (const literal of literals) {
      const allowed = literal === ' · ' || /^[A-Za-z0-9_.\-/${}]*$/.test(literal)
      assert.ok(allowed, `texte interdit dans le mod : ${JSON.stringify(literal)}`)
    }
    assert.doesNotMatch(source.replace(/·/g, ''), /[^\x00-\x7F]/, 'aucun caractère accentué ni typographique hors du séparateur')
  })
})
