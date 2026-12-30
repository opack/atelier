// `atelier check-merge --base <ref>`, run by the CI of the project on each pull request: what HEAD
// brings since its merge base with `ref`, and the specs as committed in HEAD.

import { changedWorkItemDirectories, checkMergeRefusal } from '../check-merge.mjs'
import { parseFrontMatter, FIXED_NAMES } from '../common.mjs'
import { reviewCodeFiles } from '../review.mjs'
import { catFileBatch, findProjectRoot, gitObjectExists, gitPaths, requireConfig } from './common.mjs'
import { mergeBaseOf } from './integration.mjs'

const USAGE = 'Usage : atelier check-merge --base <ref> (la branche cible de la PR, par exemple origin/main)'

function fail(message) {
  console.error(message)
  process.exit(1)
}

export function commandCheckMerge(options) {
  const position = options.indexOf('--base')
  const base = position >= 0 ? options[position + 1] : null
  if (!base || base.startsWith('-')) fail(USAGE)
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (!gitObjectExists(projectRoot, `${base}^{commit}`)) {
    fail(`Base ${base} introuvable : récupère-la (git fetch ; en CI, checkout avec l’historique complet).`)
  }
  const { mergeBase, error } = mergeBaseOf(projectRoot, base)
  if (error) fail(error.message)
  const files = gitPaths(projectRoot, ['diff', '--name-only', '--no-renames', '-z', mergeBase, 'HEAD'])
  const directories = changedWorkItemDirectories(files, config.workItemsDir)
  const specFiles = directories.map((directory) => `${config.workItemsDir}/${directory}/${FIXED_NAMES.spec}`)
  const specs = catFileBatch(projectRoot, specFiles.map((specFile) => `HEAD:${specFile}`))
  // A directory removed or renamed by the pull request has no spec in HEAD: it is left out.
  const workItems = directories.flatMap((directory, index) => (specs[index]
    ? [{
      directory,
      data: parseFrontMatter(specs[index].content.toString('utf8')).data,
      specFile: specFiles[index],
      specChanged: files.includes(specFiles[index]),
    }]
    : []))
  const refusal = checkMergeRefusal({ codeFiles: reviewCodeFiles(files, config), workItems, base })
  if (refusal) fail(refusal)
  console.log(`check-merge : la PR peut être fusionnée dans ${base}.`)
}
