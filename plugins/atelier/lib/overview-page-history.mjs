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
  unattachedCount: (count, mode) => `${count} ${count > 1 ? 'commits non rattachés' : 'commit non rattaché'} à un chantier${mode === 'companion' ? ' (dépôts du projet et du compagnon)' : ''}.`,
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
}

// The id of the panel, controlled by the buttons of the column « Historique ».
export const HISTORY_PANEL_ID = 'atelier-history'

const PANEL_WIDTH = 'min(30rem,90vw)'

export const HISTORY_STYLE = [
  // Beside the page, under the bar of the tabs; a long block scrolls on its own, under the closing button.
  `#${HISTORY_PANEL_ID}{position:fixed;top:var(--tabs-height);right:0;bottom:0;z-index:1;display:flex;flex-direction:column}`,
  `#${HISTORY_PANEL_ID}{box-sizing:border-box;width:${PANEL_WIDTH};padding:.75rem 1rem;background:#fff;border-left:1px solid #555;box-shadow:0 0 8px #0004;overflow-wrap:anywhere}`,
  `#${HISTORY_PANEL_ID}>button{align-self:flex-end}`,
  `#${HISTORY_PANEL_ID}>div{overflow-y:auto}`,
  // While it is open, the page can scroll sideways past it, without reflowing: `startHistoryPanel` brings the
  // button pressed beside the panel, so that the others of its column stay within reach.
  `body:has(#${HISTORY_PANEL_ID}:not([hidden]))::after{content:"";position:absolute;top:0;left:100%;width:${PANEL_WIDTH};height:1px}`,
  `[data-history]{scroll-margin:var(--tabs-height) calc(${PANEL_WIDTH} + 1rem) 0 0}`,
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
export function lastActionAt({ decisions, bypasses, commits }) {
  const dates = [...[...decisions, ...bypasses].map(({ commit }) => commit.committedAt), ...commits.map(({ committedAt }) => committedAt)]

  return dates.sort((a, b) => Date.parse(b) - Date.parse(a))[0]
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

// The bypasses and the number of commits without a work item, under their title; nothing without them.
export function unattachedHistoryHtml(model, { e, link }) {
  const texts = HISTORY_PAGE_TEXTS
  const { unattachedBypasses, unattachedCount } = model.history
  if (!unattachedBypasses.length && !unattachedCount) {
    return ''
  }
  const bypasses = unattachedBypasses.length ? list(unattachedBypasses.map(bypassText), link) : ''
  const count = unattachedCount ? `<p>${e(texts.unattachedCount(unattachedCount, model.mode))}</p>` : ''

  return `<h3>${e(texts.unattached)}</h3>${bypasses}${count}`
}
