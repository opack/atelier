// Section « Historique » of the page of the overview (FEAT-90): the actions of the window, by work
// item. Pure: `escape`, `utcDate` and `reasonText` (the text of a code of unavailability) are given by
// the page, which avoids an import cycle. Every datum of the model goes through `escape`, or through `link`, which also
// links the identifiers. The model
// gives its lists already ordered, most recent first.

export const HISTORY_PAGE_TEXTS = {
  window: (since, until) => `Actions du ${since} au ${until}.`,
  incomplete: 'Historique incomplet : dans un clone superficiel, des commits et des décisions peuvent manquer.',
  unavailable: {
    project: (reason) => `Fusions non disponibles : ${reason}.`,
    companion: (reason) => `Clôtures non disponibles : ${reason}.`,
  },
  unattachedCount: (count, mode) => `${count} ${count > 1 ? 'commits non rattachés' : 'commit non rattaché'} à un chantier${mode === 'companion' ? ' (dépôts du projet et du compagnon)' : ''}.`,
  none: 'Aucune action rattachée à un chantier sur la période.',
  unattached: 'Sans chantier',
  workItem: (id, title) => (title === undefined ? id : `${id} : ${title}`),
  decisions: {
    merge: () => 'fusion',
    closure: () => 'clôture',
    verdict: ({ verdict }) => `verdict : ${verdict}`,
    signature: ({ signedBy }) => `signature par ${signedBy}`,
  },
  decision: (what, day) => `${what}, le ${day}`,
  dateFromCommit: ' (date du commit)',
  committedOn: (day) => ` (commit du ${day})`,
  bypass: (reasons, day, author) => `débrayage : ${reasons.join(' ; ')}, le ${day}, ${author}`,
  otherCommits: (count) => `Autres commits : ${count}`,
  commit: (subject, day, author) => `${subject}, le ${day}, ${author}`,
}

// The day of an ISO 8601 date in UTC (as `committedAt`), or of a day already written as such.
const dayOf = (date) => date.slice(0, 10)

function decisionText({ date, dateFromCommit, commit, ...decision }) {
  const texts = HISTORY_PAGE_TEXTS
  const [day, committed] = [dayOf(date), dayOf(commit.committedAt)]
  const text = texts.decision(texts.decisions[decision.kind](decision), day)
  if (dateFromCommit) {
    return text + texts.dateFromCommit
  }
  return day === committed ? text : text + texts.committedOn(committed)
}

const bypassText = ({ commit, reasons }) => HISTORY_PAGE_TEXTS.bypass(reasons, dayOf(commit.committedAt), commit.author)
const commitText = ({ subject, committedAt, author }) => HISTORY_PAGE_TEXTS.commit(subject, dayOf(committedAt), author)

// The block of a work item, or of the bypasses without one: decisions and bypasses mixed, by commit
// date, then the other commits folded.
function block(heading, { decisions = [], bypasses, commits = [] }, { e, link }) {
  const list = (texts) => `<ul>${texts.map((text) => `<li>${link(text)}</li>`).join('')}</ul>`
  const actions = [
    ...decisions.map((decision) => ({ at: decision.commit.committedAt, text: decisionText(decision) })),
    ...bypasses.map((bypass) => ({ at: bypass.commit.committedAt, text: bypassText(bypass) })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  const parts = [`<h3>${link(heading)}</h3>`]
  if (actions.length) {
    parts.push(list(actions.map(({ text }) => text)))
  }
  if (commits.length) {
    parts.push(`<details><summary>${e(HISTORY_PAGE_TEXTS.otherCommits(commits.length))}</summary>${list(commits.map(commitText))}</details>`)
  }
  return parts.join('')
}

// The body of the section (after its heading): what is said of the whole window, then one block per
// work item and the bypasses without one. `model` is the model of the overview.
export function historyBody(model, { escape: e, link, utcDate, reasonText }) {
  const texts = HISTORY_PAGE_TEXTS
  const { since, until, incomplete, mergesUnavailable, unattachedCount, workItems, unattachedBypasses } = model.history
  const notes = [texts.window(utcDate(since), utcDate(until))]
  if (incomplete) {
    notes.push(texts.incomplete)
  }
  if (mergesUnavailable) {
    notes.push(texts.unavailable[model.mode](reasonText(mergesUnavailable)))
  }
  if (!workItems.length && !unattachedBypasses.length) {
    notes.push(texts.none)
  }
  if (unattachedCount) {
    notes.push(texts.unattachedCount(unattachedCount, model.mode))
  }
  const titles = new Map(model.workItems.map(({ id, title }) => [id, title]))
  const blocks = workItems.map((activity) => block(texts.workItem(activity.id, titles.get(activity.id)), activity, { e, link }))
  if (unattachedBypasses.length) {
    blocks.push(block(texts.unattached, { bypasses: unattachedBypasses }, { e, link }))
  }
  return notes.map((note) => `<p>${e(note)}</p>`).join('') + blocks.join('')
}
