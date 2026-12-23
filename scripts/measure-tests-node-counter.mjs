// Preloaded through NODE_OPTIONS by scripts/measure-tests.mjs: counts the node processes of a test file and sends
// the git traces of the CLI (bin/atelier) to their own directory. Silent; does nothing outside a measurement.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const nodeDir = process.env.ATELIER_MEASURE_NODE_DIR
if (nodeDir) {
  try {
    fs.writeFileSync(path.join(nodeDir, `${process.pid}-${crypto.randomBytes(4).toString('hex')}`), '')
    const script = path.resolve(process.argv[1] ?? '').replaceAll('\\', '/')
    const traceDir = process.env.GIT_TRACE2_EVENT
    if (script.endsWith('/bin/atelier') && traceDir) {
      const cliDir = path.join(traceDir, 'cli')
      fs.mkdirSync(cliDir, { recursive: true })
      process.env.GIT_TRACE2_EVENT = cliDir
    }
  } catch {
    // A measurement must never break the process it observes.
  }
}
