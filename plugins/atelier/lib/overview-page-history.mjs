// The history in the page of the overview (FEAT-90): its window, told in the header of its column, what it may
// miss, told above the table of the work items, and the panel with one block per work item. Pure: `e`
// (escaping), `link` (escaping, then linking the identifiers), `utcDate` and `reasonText` (the text of a code
// of unavailability) are given by the page, which avoids an import cycle; every datum of the model goes through
// `e` or `link`. The model gives its lists already ordered, most recent first. The `data-` attributes are read
// by `startHistoryPanel` (overview-history-script.mjs).

import { VOCABULARY } from './vocabulary.mjs'

export const HISTORY_PAGE_TEXTS = {
  period: (days) => (days === 1 ? '(dernier jour)' : `(${days} derniers jours)`),
  window: (since, until) => `Actions du ${since} au ${until}`,
  incomplete: 'Historique incomplet : dans un clone superficiel, des commits et des décisions peuvent manquer.',
  unavailable: {
    project: (reason) => `Fusions non disponibles : ${reason}.`,
    companion: (reason) => `Clôtures non disponibles : ${reason}.`,
  },
  unattached: (days) => `Commits ${days === 1 ? 'du dernier jour' : `des ${days} derniers jours`} qui ne sont rattachés à aucun chantier.`,
  nothingUnattached: 'Aucun commit sans chantier à montrer.',
  // The table of what has no work item (overview-page-unattached.mjs); the kinds in the order of its counters.
  unattachedColumns: { date: VOCABULARY.report.date, kind: 'Type', commit: 'Commit', description: 'Description', author: 'Auteur' },
  kinds: {
    other: 'Hors chantier',
    bypass: 'Débrayage',
    'work-item-reservation': 'Réservation de chantier',
    'adr-reservation': 'Réservation d’ADR',
    merge: 'Fusion',
  },
  noUnattached: 'Aucune ligne ne correspond.',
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
}

// The id of the panel, controlled by the buttons of the column « Historique ».
export const HISTORY_PANEL_ID = 'atelier-history'

export const HISTORY_STYLE = [
  // Beside the page, under the bar of the tabs; a long block scrolls on its own, under the closing button.
  `#${HISTORY_PANEL_ID}{position:fixed;top:var(--tabs-height);right:0;bottom:0;z-index:1;display:flex;flex-direction:column}`,
  `#${HISTORY_PANEL_ID}{box-sizing:border-box;width:min(30rem,90vw);padding:.75rem 1rem;background:#fff;border-left:1px solid #555;box-shadow:0 0 8px #0004;overflow-wrap:anywhere}`,
  `#${HISTORY_PANEL_ID}>button{align-self:flex-end}`,
  `#${HISTORY_PANEL_ID}>div{overflow-y:auto}`,
  `#${HISTORY_PANEL_ID} table{width:100%}`,
  // The name of an author breaks between its words, not inside one.
  `#${HISTORY_PANEL_ID} :is(th,td):last-child{overflow-wrap:break-word}`,
  // The types of what has no work item, one color each: the work done outside of one stands out.
  '.pill[class*=kind-]{max-width:none}',
  '.kind-other{--pill:#8a4b00;--pill-text:#fff;--badge:#4a2300}',
  '.kind-bypass{--pill:#b3261e;--pill-text:#fff;--badge:#660000}',
  '.kind-work-item-reservation{--pill:#c9dcfa}',
  '.kind-adr-reservation{--pill:#ffe999}',
  '.kind-merge{--pill:#dcdcdc}',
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

const list = (texts, link) => `<ul>${texts.map((text) => `<li>${link(text)}</li>`).join('')}</ul>`

// The date of the most recent commit among the actions of a work item.
export function latestActionDate({ decisions, bypasses, commits }) {
  const actionCommits = [...decisions.map(({ commit }) => commit), ...bypasses.map(({ commit }) => commit), ...commits]
  const dates = actionCommits.map(({ committedAt }) => committedAt)

  return dates.sort().at(-1)
}

// The other commits of a work item, the most recent first as the model gives them.
function commitsTable(commits, { e, link }) {
  const { date, description, author } = HISTORY_PAGE_TEXTS.unattachedColumns
  const heads = [date, description, author].map((title) => `<th scope="col" class="centered">${e(title)}</th>`)
  const rows = commits.map((commit) => `<tr><td class="date">${e(dayOf(commit.committedAt))}</td><td>${link(commit.subject)}</td><td>${e(commit.author)}</td></tr>`)

  return `<table><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
}

// The block of a work item, hidden until the panel shows it: decisions and bypasses mixed, by commit date,
// then the other commits, unfolded. Its heading names the panel.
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
    parts.push(`<details open><summary>${e(HISTORY_PAGE_TEXTS.otherCommits(commits.length))}</summary>${commitsTable(commits, { e, link })}</details>`)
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

// The period of the window, its bounds on hover: what follows the title of the column.
export function historyWindowHtml({ historyDays, since, until }, { e, utcDate }) {
  const bounds = HISTORY_PAGE_TEXTS.window(utcDate(since), utcDate(until))

  return ` <span class="window" title="${e(bounds)}">${e(HISTORY_PAGE_TEXTS.period(historyDays))}</span>`
}

// What the history may miss.
export function historyNotesHtml(model, { e, reasonText }) {
  const texts = HISTORY_PAGE_TEXTS
  const { incomplete, mergesUnavailable } = model.history
  const notes = []
  if (incomplete) {
    notes.push(texts.incomplete)
  }
  if (mergesUnavailable) {
    notes.push(texts.unavailable[model.mode](reasonText(mergesUnavailable)))
  }

  return notes.map((note) => `<p>${e(note)}</p>`).join('')
}
