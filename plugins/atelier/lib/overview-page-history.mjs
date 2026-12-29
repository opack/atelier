// The history in the page of the overview (FEAT-90): its window, told above the table of the work items, the
// panel with one block per work item, and what has no work item. Pure: `e` (escaping), `link` (escaping, then
// linking the identifiers), `utcDate` and `reasonText` (the text of a code of unavailability) are given by
// the page, which avoids an import cycle; every datum of the model goes through `e` or `link`. The model
// gives its lists already ordered, most recent first. The `data-` attributes are read by `startHistoryPanel`
// (overview-history-script.mjs).

export const HISTORY_PAGE_TEXTS = {
  window: (since, until) => `Colonne « Historique » : actions du ${since} au ${until}.`,
  incomplete: 'Historique incomplet : dans un clone superficiel, des commits et des décisions peuvent manquer.',
  unavailable: {
    project: (reason) => `Fusions non disponibles : ${reason}.`,
    companion: (reason) => `Clôtures non disponibles : ${reason}.`,
  },
  unattached: 'Sans chantier (30 derniers jours)',
  openButton: (id, day) => `Historique de ${id}, dernière action le ${day}`,
  close: 'Fermer',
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
  unattachedCommit: (shortHash, subject, author) => `${shortHash} ${subject}, ${author}`,
}

// The id of the panel, controlled by the buttons of the column « Historique ».
export const HISTORY_PANEL_ID = 'atelier-history'

export const HISTORY_STYLE = [
  // Beside the page, under the bar of the tabs; a long block scrolls on its own, under the closing button.
  `#${HISTORY_PANEL_ID}{position:fixed;top:var(--tabs-height);right:0;bottom:0;z-index:1;display:flex;flex-direction:column}`,
  `#${HISTORY_PANEL_ID}{box-sizing:border-box;width:min(30rem,90vw);padding:.75rem 1rem;background:#fff;border-left:1px solid #555;box-shadow:0 0 8px #0004;overflow-wrap:anywhere}`,
  `#${HISTORY_PANEL_ID}>button{align-self:flex-end}`,
  `#${HISTORY_PANEL_ID}>div{overflow-y:auto}`,
].join('')

// The day of an ISO 8601 date in UTC (as `committedAt`), or of a day already written as such.
export const dayOf = (date) => date.slice(0, 10)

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

const list = (texts, link) => `<ul>${texts.map((text) => `<li>${link(text)}</li>`).join('')}</ul>`

// The date of the most recent commit among the actions of a work item.
export function latestActionDate({ decisions, bypasses, commits }) {
  const actionCommits = [...decisions.map(({ commit }) => commit), ...bypasses.map(({ commit }) => commit), ...commits]
  const dates = actionCommits.map(({ committedAt }) => committedAt)

  return dates.sort().at(-1)
}

// The block of a work item, hidden until the panel shows it: decisions and bypasses mixed, by commit date,
// then the other commits folded. Its heading names the panel.
function block({ id, decisions, bypasses, commits }, title, { e, link }) {
  const heading = HISTORY_PAGE_TEXTS.workItem(id, title)
  const actions = [
    ...decisions.map((decision) => ({ at: decision.commit.committedAt, text: decisionText(decision) })),
    ...bypasses.map((bypass) => ({ at: bypass.commit.committedAt, text: bypassText(bypass) })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

  const parts = [`<h3 id="${HISTORY_PANEL_ID}-${e(id)}">${link(heading)}</h3>`]
  if (actions.length) {
    parts.push(list(actions.map(({ text }) => text), link))
  }
  if (commits.length) {
    parts.push(`<details><summary>${e(HISTORY_PAGE_TEXTS.otherCommits(commits.length))}</summary>${list(commits.map(commitText), link)}</details>`)
  }
  return `<div data-history-of="${e(id)}" hidden>${parts.join('')}</div>`
}

// The panel, closed: its closing button, then the block of each work item. `model` is the model of the overview.
export function historyPanelHtml(model, { e, link }) {
  const titles = new Map(model.workItems.map(({ id, title }) => [id, title]))
  const blocks = model.history.workItems.map((activity) => block(activity, titles.get(activity.id), { e, link }))
  const closeButton = `<button type="button" data-history-close>${e(HISTORY_PAGE_TEXTS.close)}</button>`

  return `<div id="${HISTORY_PANEL_ID}" role="dialog" tabindex="-1" hidden>${closeButton}${blocks.join('')}</div>`
}

// What is said of the whole window: its bounds, and what it may miss.
export function historyWindowHtml(model, { e, utcDate, reasonText }) {
  const texts = HISTORY_PAGE_TEXTS
  const { since, until, incomplete, mergesUnavailable } = model.history
  const notes = [texts.window(utcDate(since), utcDate(until))]
  if (incomplete) {
    notes.push(texts.incomplete)
  }
  if (mergesUnavailable) {
    notes.push(texts.unavailable[model.mode](reasonText(mergesUnavailable)))
  }

  return notes.map((note) => `<p>${e(note)}</p>`).join('')
}

const unattachedCommitText = ({ hash, subject, author }) => HISTORY_PAGE_TEXTS.unattachedCommit(hash.slice(0, 7), subject, author)

// The commits `commits`, the most recent first, under one title per day in UTC.
function commitsByDayHtml(commits, { e, link }) {
  const days = [...Map.groupBy(commits, ({ committedAt }) => dayOf(committedAt))]

  return days.map(([day, ofTheDay]) => `<h4>${e(day)}</h4>${list(ofTheDay.map(unattachedCommitText), link)}`).join('')
}

// The bypasses, then the commits without a work item, under their title; nothing without them.
export function unattachedHistoryHtml(model, { e, link }) {
  const { unattachedBypasses, unattachedCommits } = model.history
  if (!unattachedBypasses.length && !unattachedCommits.length) {
    return ''
  }
  const bypasses = unattachedBypasses.length ? list(unattachedBypasses.map(bypassText), link) : ''

  return `<h3>${e(HISTORY_PAGE_TEXTS.unattached)}</h3>${bypasses}${commitsByDayHtml(unattachedCommits, { e, link })}`
}
