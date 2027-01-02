// Texts of the page of the overview (FEAT-87). Pure: the texts of the section « Incohérences » and of the history
// are kept with them.

import { UNVERIFIABLE_CAUSES } from './delivery.mjs'
import { HISTORY_PAGE_TEXTS } from './overview-page-history.mjs'
import { PROBLEMS_PAGE_TEXTS } from './overview-page-problems.mjs'
import { PROBLEMS_WARNING_TEXTS } from './problems.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// A setting value as the CLI writes it (a string between quotes, anything else as JSON); a string stays as written.
const json = (value) => (typeof value === 'string' ? `"${value}"` : JSON.stringify(value))

// The states of a work item.
const STATES = {
  draft: 'Brouillon',
  ready: 'Prêt',
  blocked: 'Bloqué',
  signed: 'Signé',
  'in-progress': 'En cours',
  done: 'Clos',
  delivered: 'Livré',
  abandoned: 'Abandonné',
}

// Those of a follow-up resumed by a work item: an abandoned one resumes nothing.
const { abandoned, ...RESUMED_STATES } = STATES

// Every text shown by the page (to translate as one block; the section « Incohérences » and the history are
// `problems` and `history`, kept in overview-page-problems.mjs and overview-page-history.mjs). A function takes the datum it speaks of.
export const TEXTS = {
  title: 'Vue d’ensemble',
  lang: 'fr',
  // The table of the section « À propos »: the heading of each row, then the values that are not data.
  about: {
    generatedAt: 'Généré le',
    mode: 'Mode',
    referenceBranch: 'Branche de référence',
    modes: { project: 'Projet', companion: 'Compagnon' },
    noReferenceBranch: 'Aucune',
  },
  notFetched: 'Le remote n’a pas été récupéré : cette page est peut-être incomplète.',
  steps: {
    draft: 'brouillon',
    plan: 'à planifier',
    tests: 'tests d’abord',
    build: 'implémentation',
    reviewed: 'revue enregistrée',
    'work-item-review': 'revue du chantier',
    done: 'clos',
    abandoned: 'abandonné',
    'epic-children': 'en attente de ses enfants',
    'epic-close': 'enfants clos : à clôturer',
    'epic-abandon': 'enfants tous abandonnés : à abandonner',
    'plan-unreadable': 'plan illisible',
    unreadable: 'illisible',
  },
  states: STATES,
  unreadableStep: (label, key, value) => `${label} (${key} : « ${value} »)`,
  unknownKeyStep: (label, key) => `${label} (clé inconnue : ${key})`,
  fallbackReasons: {
    'parent-not-found': (parent) => `le parent ${parent} est introuvable dans les branches du projet`,
    'parent-cycle': (parent) => `cycle rel_parent sur ${parent}`,
  },
  baseUnavailable: {
    diverged: (branch) => `base indisponible : la branche d’intégration ${branch} a divergé de sa branche distante ; synchronise-la par une fusion de sa branche distante, jamais un rebase (sur elle : git merge --no-edit <remote>/${branch}, puis git push ; atelier list --ready nomme le remote)`,
    missing: (branch) => `base indisponible : la branche d’intégration ${branch} est introuvable ; récupère-la (git fetch) ou pousse-la`,
  },
  causes: {
    // Why git cannot verify a delivery.
    ...UNVERIFIABLE_CAUSES,
    // Why a work item cannot start.
    'not-found': (cause) => `${cause.dependency} : introuvable`,
    abandoned: (cause) => `${cause.dependency} : abandonnée`,
    'not-done': (cause) => `${cause.dependency} : pas close (statut : ${cause.status})`,
    'not-in-base': (cause) => {
      const places = []
      if (cause.branches.length) {
        places.push(`done sur ${cause.branches.join(', ')}`)
      }
      if (cause.uncommitted) {
        places.push('done sur le disque, pas commitée')
      }
      return `${cause.dependency} : close mais pas dans la branche de base (${places.join(' ; ')})`
    },
    'base-unavailable': (cause) => {
      const text = textOf(TEXTS.baseUnavailable, cause.reason)
      return text ? text(cause.branch) : `base indisponible : branche d’intégration ${cause.branch}`
    },
  },
  warnings: {
    'no-reference-branch': 'Branche de référence introuvable : les chantiers dont la base est la branche par défaut ne sont pas jugés.',
    'base-fallback': (warning) => `Attention : base de ${warning.id} prise sur la branche de référence : ${(textOf(TEXTS.fallbackReasons, warning.reason) ?? (() => warning.reason))(warning.parent)}.`,
    'invalid-wip-limit': (warning) => `Attention : wipLimit ${json(warning.value)} ignoré : un entier strictement positif est attendu.`,
    'invalid-epic-priority': (warning) => `Attention : epicPriority ${json(warning.value)} ignoré : une liste d’identifiants d’EPIC est attendue.`,
    // These entries cover the contract (FEAT-87 AC-5: one text per code of the *Warning types); the page shows the warnings of `problems` by problemsWarningMessage.
    'invalid-stale-days': PROBLEMS_WARNING_TEXTS['invalid-stale-days'],
    'invalid-history-days': PROBLEMS_WARNING_TEXTS['invalid-history-days'],
    'worktree-other-volume': PROBLEMS_WARNING_TEXTS['worktree-other-volume'],
    'epic-base-unavailable': PROBLEMS_WARNING_TEXTS['epic-base-unavailable'],
    'unknown-epic': (warning) => `Attention : epicPriority : ${warning.id} est inconnu ou n’est pas un EPIC, ignoré.`,
  },
  relations: { parent: 'a pour parent', 'depends-on': 'dépend de', origin: 'a pour origine', replaces: 'remplace' },
  followUp: (followUp) => `suite ${followUp}`,
  // The relations of the popup of an identifier, in both directions, in the order shown.
  popupRelations: {
    dependsOn: 'dépend de',
    awaitedBy: 'attendu par',
    origin: 'a pour origine',
    originOf: 'à l’origine de',
    replaces: 'remplace',
    replacedBy: 'remplacé par',
  },
  noRelations: 'Aucune relation à montrer',
  graphTitle: 'Graphe des relations entre chantiers',
  graphNotFound: 'introuvable',
  graphTableWins: 'Le tableau ci-dessus fait foi : des traits peuvent passer sous un nœud.',
  // The table of the relations.
  relationsTable: {
    columns: { source: VOCABULARY.epicPlan.columns.workItem, relation: 'Relation', target: 'Chantier lié' },
    // The field above the table, which looks in the two columns of work items.
    eitherField: 'Chantier ou chantier lié',
    noResult: 'Aucune relation ne correspond.',
  },
  problems: PROBLEMS_PAGE_TEXTS,
  history: HISTORY_PAGE_TEXTS,
  sections: { workItems: 'Chantiers', followUps: 'Suites ouvertes', problems: 'Incohérences', relations: 'Relations', about: 'À propos' },
  tabs: 'Sections de la page',
  // Reasons of unavailability by code; an unknown code is shown as written.
  unavailableReasons: { 'no-reference-branch': 'branche de référence introuvable' },
  unavailable: (section, reason) => `Section non disponible : ${section} (${reason})`,
  sectionUnavailable: (reason) => `Section non disponible : ${reason}`,
  // What the bars of the two tables share.
  filters: {
    search: 'Recherche',
    reset: 'Effacer les filtres',
    clearSorts: 'Effacer les tris',
    // On hover.
    clearSortsAndFields: 'Rend l’ordre par défaut et vide aussi les champs de filtre des colonnes',
    choices: 'Liste des choix',
    clearField: 'Vider le champ',
    fieldButton: (label) => `Filtre « ${label} »`,
    shown: 'Lignes affichées :',
    outOf: 'sur',
  },
  // The keys of the columns that are sorted in more than one way.
  sortKeys: { number: 'N°', id: 'ID' },
  // The table of the work items.
  workItems: {
    none: 'Aucun chantier',
    columns: {
      favorite: 'Favoris',
      id: 'Identifiant',
      title: 'Titre',
      epic: 'EPIC',
      lot: VOCABULARY.epicPlan.columns.lot,
      state: 'État',
      history: 'Historique',
      progress: 'Avancement',
      causes: 'Causes',
      branch: 'Branche',
      documents: 'Documents',
    },
    favorite: (id) => `Favori : ${id}`,
    typeFilter: 'Type',
    // The counter of the work items that are not closed.
    openFilter: 'Ouverts',
    openGroup: 'États réunis par « Ouverts »',
    itemField: VOCABULARY.epicPlan.columns.workItem,
    noResult: `Aucun chantier à montrer. Les clos sont peut-être masqués : choisir « ${STATES.done} », « ${STATES.delivered} » ou « ${STATES.abandoned} ».`,
  },
  awaitingDelivery: 'Clos (en attente de livraison)',
  // In a companion, what git answered of the delivery that is awaited.
  unprovenDelivery: 'livraison non prouvée',
  unverifiableDelivery: (cause) => `livraison non vérifiable : ${cause}`,
  shownIn: (location) => `(lu dans ${location})`,
  readFrom: (location) => `Lu dans ${location}`,
  // The documents of a work item that the page links to, by their key in the model, in the order shown.
  documents: { review: VOCABULARY.review.heading, report: 'Bilan' },
  slice: (current, count) => `tranche ${current}/${count}${current > count ? ' (absente du plan)' : ''}`,
  readyUnavailable: (reason) => `Calcul des prêts non disponible : ${reason}`,
  // The table of the follow-ups.
  followUps: {
    title: (count) => `${TEXTS.sections.followUps} (${count})`,
    none: 'Aucune suite ouverte.',
    columns: {
      id: 'Suite',
      epic: 'EPIC',
      text: 'Texte',
      state: 'État',
      by: 'Traitée par',
      created: 'Créée le',
    },
    originField: 'Chantier d’origine',
    // In the order of the list of the states.
    states: { open: 'Ouverte', ...RESUMED_STATES },
    dateUnknown: 'date inconnue',
    noResult: 'Aucune suite ne correspond.',
  },
  wip: (count, limit, reached) => `Travaux en cours (hors EPIC) : ${count}, limite ${limit}${reached ? ' (limite atteinte)' : ''}`,
}

export const capitalized = (words) => words.charAt(0).toUpperCase() + words.slice(1)

// Text of `code` in a dictionary of `TEXTS`: an own entry only, never one of the prototype.
export const textOf = (dictionary, code) => (Object.hasOwn(dictionary, code) ? dictionary[code] : undefined)
