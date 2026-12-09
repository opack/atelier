import { cpSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Template repositories (TEC-75): one per key and per test process, built on first request and
// copied afterwards by `fs.cpSync`, which spawns no process. A copy is self-contained (no clone,
// no alternates, no link), so changing a copy never touches the template or another copy.
// A template holds nothing specific to a test: only what depends on its key.

const templates = new Map()

// Builds the template of `key` with `build(templateDirectory)` on first request, then copies it
// into `directory` (which exists and is empty).
function copyOfTemplate(key, build, directory) {
  if (!templates.has(key)) {
    const templateDirectory = realpathSync.native(mkdtempSync(join(tmpdir(), 'atelier-template-')))
    build(templateDirectory)
    templates.set(key, templateDirectory)
  }
  cpSync(templates.get(key), directory, { recursive: true })
}

process.on('exit', () => {
  for (const directory of templates.values()) rmSync(directory, { recursive: true, force: true })
})

export { copyOfTemplate }
