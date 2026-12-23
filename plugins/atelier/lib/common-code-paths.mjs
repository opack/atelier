// Which paths of the code repository are not code: part of the shared ground (common.mjs). Pure functions.

// ---------- Paths ----------

// Local settings of Claude Code in the working copy (written by `atelier companion setup`).
export const LOCAL_SETTINGS = '.claude/settings.local.json'

// Patterns of the paths that are not code in the code repository: the free paths, the work item
// documents and the atelier state. `config` = { freePaths, workItemsDir, mode }. With a companion
// (mode `companion`) the work items live elsewhere and `freePaths` holds only the ones the companion
// declared: the client's README.md, docs/ or work item folders are code, `.claude/settings.local.json`
// (written by `atelier companion`) is not.
export function nonCodePaths(config) {
  if (config.mode === 'companion') {
    return [...config.freePaths, '.atelier/**', LOCAL_SETTINGS]
  }
  return [...config.freePaths, `${config.workItemsDir}/**`, '.atelier/**']
}
