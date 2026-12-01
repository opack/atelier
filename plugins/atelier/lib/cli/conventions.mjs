// conventions command: names of branch and subjects of commit built from the declared conventions.

import { buildBranchName, buildCommitSubject, resolveTemplate } from '../conventions.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Resolved template of `key`, or the end of the command on a refused one.
function templateOrFail(config, key) {
  const resolved = resolveTemplate(config, key)
  if (resolved.error) fail(resolved.error)
  return resolved.template
}

function print(built) {
  if (built.error) fail(built.error)
  console.log(built.value)
}

const USAGE = 'Usage : atelier conventions branch <TYPE> <ID> <slug> | atelier conventions commit <prefix> <scope> <ID> <description>'

export function commandConventions([subcommand, ...values]) {
  const config = requireConfig(findProjectRoot())
  if (subcommand === 'branch' && values.length === 3) {
    const template = templateOrFail(config, 'branchFormat')
    if (template === null) fail('Aucune convention de branche n’est déclarée (branchFormat à null) : reste sur la branche courante ou demande un nom à l’utilisateur.')
    const [type, id, slug] = values
    return print(buildBranchName(template, { type, id, slug }))
  }
  if (subcommand === 'commit' && values.length === 4) {
    const template = templateOrFail(config, 'commitFormat')
    const [prefix, scope, id, description] = values
    return print(buildCommitSubject(template, { prefix, scope, id, description }))
  }
  fail(USAGE)
}
