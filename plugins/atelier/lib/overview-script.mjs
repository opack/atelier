// The rule of age shared by `atelier list --problems` and the overview page. No import: the page
// embeds these functions as text (String(fn)), so each one stands alone, without free variables.

// Days between the last commit and the generation (ISO 8601 dates); fractional.
export function ageInDays(lastCommitAt, generatedAt) {
  return (Date.parse(generatedAt) - Date.parse(lastCommitAt)) / (24 * 60 * 60 * 1000)
}

// Whether a work item is stale: its last commit is more than `staleDays` days older than `generatedAt`.
export function isStale(lastCommitAt, generatedAt, staleDays) {
  return (Date.parse(generatedAt) - Date.parse(lastCommitAt)) / (24 * 60 * 60 * 1000) > staleDays
}
