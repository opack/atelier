// Oracle of the test-name reader (TEC-95): runs test files against a stand-in for node:test that
// records the path of each describe / it / test call. Describe bodies run, test bodies never do.
// This module plays three parts: the customization hook that redirects node:test to it, the
// stand-in itself (in the child process), and recordedTestPaths() (in the calling test).
import { spawnSync } from 'node:child_process'

const SELF = import.meta.url

export function resolve(specifier, context, nextResolve) {
  return specifier === 'node:test' ? { url: SELF, shortCircuit: true } : nextResolve(specifier, context)
}

const enclosing = []

function record(name) {
  globalThis.recordedTestPaths?.push([...enclosing, String(name)])
}

function suiteStandIn(name, ...rest) {
  record(name)
  const body = rest.find((value) => typeof value === 'function')
  enclosing.push(String(name))
  try {
    body?.()
  } finally {
    enclosing.pop()
  }
}

function testStandIn(name) {
  record(name)
}

function hookStandIn(hook) {
  (globalThis.recordedAfterHooks ??= []).push(hook)
}

for (const standIn of [suiteStandIn, testStandIn]) standIn.only = standIn.skip = standIn.todo = standIn

// The default export of node:test is test itself, carrying the other declarations as members.
const defaultStandIn = (...args) => testStandIn(...args)
Object.assign(defaultStandIn, {
  only: testStandIn, skip: testStandIn, todo: testStandIn,
  describe: suiteStandIn, suite: suiteStandIn, it: testStandIn, test: testStandIn,
  after: hookStandIn, before: hookStandIn, afterEach: hookStandIn, beforeEach: hookStandIn,
})

export {
  suiteStandIn as describe, suiteStandIn as suite, testStandIn as it, testStandIn as test,
  testStandIn as only, testStandIn as skip, testStandIn as todo,
  hookStandIn as after, hookStandIn as before, hookStandIn as afterEach, hookStandIn as beforeEach,
  defaultStandIn as default,
}

const DRIVER = `
import { register } from 'node:module'
import { pathToFileURL } from 'node:url'
const [recorder, ...files] = process.argv.slice(1)
register(recorder)
const recorded = {}
for (const file of files) {
  globalThis.recordedTestPaths = recorded[file] = []
  await import(pathToFileURL(file).href)
}
for (const hook of globalThis.recordedAfterHooks ?? []) await hook()
process.stdout.write(JSON.stringify(recorded))
`

// files: absolute paths → { [file]: [[...describe names, name]] }, in call order. Throws with the
// child's output when a file cannot be loaded.
export function recordedTestPaths(files) {
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', DRIVER, SELF, ...files], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (result.status !== 0) throw new Error(`enregistrement des tests impossible :\n${result.stderr}`)
  return JSON.parse(result.stdout)
}
