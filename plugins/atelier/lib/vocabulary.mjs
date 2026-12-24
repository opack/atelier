// Vocabulary of the documents of a work item: the French terms the code reads from or writes to
// specs, plans and reviews, under canonical English keys. Pure module: it imports nothing.

function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') {
      deepFreeze(child)
    }
  }
  return Object.freeze(value)
}

export const VOCABULARY = deepFreeze({
  // Section titles required before signature, per work item type (in the order of the spec template).
  sections: {
    FEAT: {
      context: 'Contexte',
      description: 'Description',
      acceptanceCriteria: "Critères d'acceptation",
      nonFunctional: 'Non-fonctionnel',
    },
    FIX: {
      problem: 'Problème',
      reproduction: 'Reproduction',
      probableCause: 'Cause probable',
      proposedSolution: 'Solution proposée',
      nonRegressionCriterion: 'Critère de non-régression',
    },
    REF: {
      scope: 'Périmètre',
      whyNow: 'Pourquoi maintenant',
      currentState: 'État actuel',
      nonRegressionProof: 'Preuve de non-régression',
      strategy: 'Stratégie',
      endCriterion: 'Critère de fin',
    },
    TEC: {
      what: 'Quoi',
      why: 'Pourquoi',
      verification: 'Vérification',
    },
    SPIKE: {
      question: 'Question',
      why: 'Pourquoi',
      budget: 'Budget',
      answerCriteria: 'Ce qui compte comme réponse',
    },
    EPIC: {
      vision: 'Vision',
      why: 'Pourquoi',
      globalCriteria: "Critères d'acceptation globaux",
      frame: 'Cadre',
      outOfScope: 'Hors périmètre',
    },
  },
  // Per type, the key (in `sections.<TYPE>`) of the section that must hold numbered criteria.
  criteria: {
    FEAT: 'acceptanceCriteria',
    FIX: 'nonRegressionCriterion',
    TEC: 'verification',
    REF: 'endCriterion',
    EPIC: 'globalCriteria',
  },
  // Wording of the process section of CLAUDE.md when a convention is declared as null.
  process: {
    anyBranch: 'branche au choix',
    freeCommits: 'sujets de commit libres',
  },
  amendments: 'Amendements',
  amendmentEntries: {
    reopened: 'tests rouverts',
    refrozen: 'tests regelés',
    leftFreeze: 'gel quitté',
    // Marker of a reopening decided by the AI without the user (reopen-tests --ai, FEAT-77).
    aiMarker: 'Claude',
    sliceTdd: 'TDD de la tranche',
    tdd: 'TDD',
    enabled: 'activé',
    disabled: 'désactivé',
  },
  slices: 'Tranches',
  // Plan of an EPIC: the « Lots » section holds one table, one row per lot.
  epicPlan: {
    section: 'Lots',
    columns: {
      order: 'Ordre',
      workItem: 'Chantier',
      lot: 'Lot',
      envisagedType: 'Type envisagé',
      dependencies: 'Dépendances pressenties',
      coveredCriteria: 'AC globaux couverts',
    },
    // Content of a cell a lot added by `atelier epic-lot --add` has nothing to say in.
    none: '—',
  },
  plan: {
    // Separators of the segments of a slice entry (criteria, TDD), surrounded by spaces.
    segmentSeparators: ['—', '–'],
    coverage: 'AC couverts',
    tdd: 'TDD',
    yes: 'oui',
    no: 'non',
    noCode: 'sans livrable de code',
  },
  review: {
    // First word of the title of a review section in review.md (`## Revue N : <scope> : <date>`).
    heading: 'Revue',
    // Line of a review section giving the reviewed commit (`- Commit revu : <hash>`).
    reviewedCommit: 'Commit revu',
    // Scopes of a review section: slice N, the whole work item (also the `slice:` header value of
    // its review), the overall review of an EPIC with an integration branch.
    scopes: {
      slice: 'tranche',
      workItem: 'chantier',
      overall: 'ensemble',
    },
    tables: {
      blocking: 'Bloquant',
      discuss: 'À discuter',
    },
    columns: {
      point: 'Point',
      file: 'Fichier',
      treatment: 'Traitement',
    },
    treatments: {
      fixed: 'corrigé',
      testAdded: 'test ajouté',
      specAmended: 'spec amendée',
      acceptedException: 'exception acceptée',
      dismissed: 'écarté',
      postponed: 'reporté',
      requalified: 'requalifié',
      notApplicable: 'sans objet',
    },
    postponedSlice: 'tranche',
    markers: {
      resumed: 'repris',
      formerly: 'ex-',
    },
    empty: 'Aucun',
    // Head of the title of a point contesting an entry of the dossier of decisions
    // (`RD7. Contestation de <reference> : …`).
    contestation: 'Contestation de',
  },
  // Section of a plan, or of a spec without a plan, that names the one-off proofs.
  oneOffProofs: 'Preuves ponctuelles',
  // Follow-ups of a report: section titles, closing keywords of a follow-up, empty marker.
  followUps: {
    section: 'Suites',
    assumedDebt: 'Dette assumée',
    debtAndFollowUps: 'Dette et suites',
    closures: {
      dismissed: 'écartée',
      done: 'faite',
    },
    dateMarker: 'le',
    none: 'Aucune.',
  },
  // Lines of the verdict of a report (`- Verdict : …`, `- Date : …`).
  report: { verdict: 'Verdict', date: 'Date' },
  // ADR: term, header fields, section titles, scope line and trace entries.
  adr: {
    term: 'ADR',
    fields: {
      date: 'Date',
      decidedOn: 'Décision prise le',
      origins: "Chantiers d'origine",
      supersedes: 'Remplace',
      supersededBy: 'Remplacée par',
      status: 'Statut',
    },
    sections: { context: 'Contexte', decision: 'Décision', rejectedAlternatives: 'Alternatives rejetées', consequences: 'Conséquences' },
    scope: { label: 'Portée', project: 'projet' },
    trace: { accepted: 'acceptée par', rejected: 'rejetée par' },
  },
  // Entry of decisions.md written by `atelier move`: heading words and keywords of its lines.
  decisionEntry: { title: 'branche officielle de', reason: 'Raison', consequence: 'Conséquence' },
  // Shown names of the supervision levels, and of a level that cannot be resolved.
  supervision: {
    full: 'supervision complète',
    light: 'supervision légère',
    minimal: 'supervision minimale',
    invalid: 'supervision invalide',
  },
})
