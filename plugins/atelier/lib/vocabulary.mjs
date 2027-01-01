// Vocabulary of the documents of a work item: the terms the code reads from or writes to specs, plans
// and reviews, in each language, under canonical English keys. Pure module: it imports nothing.

function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') {
      deepFreeze(child)
    }
  }
  return Object.freeze(value)
}

const FRENCH = {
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
  // Process section of CLAUDE.md: the words of the template the rendering looks for, those it writes when a
  // convention is declared as null, and the line on the commits of documents, added in a companion.
  process: {
    recommendedConvention: 'convention recommandée',
    anyBranch: 'branche au choix',
    freeCommits: 'sujets de commit libres',
    companionCommits: 'Les documents du chantier se commitent dans le compagnon par la CLI',
    documentPath: '<fichier du chantier>',
    neverThroughGit: 'jamais par git dans le code du client',
  },
  amendments: 'Amendements',
  amendmentEntries: {
    reopened: 'tests rouverts',
    refrozen: 'tests regelés',
    leftFreeze: 'gel quitté',
    // Marker of a reopening decided by the AI without the user (reopen-tests --ai, FEAT-77).
    aiMarker: 'Claude',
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
    // Header of the table of configuration of a slice.
    columns: { field: 'Champ', value: 'Valeur', detail: 'Détail' },
    coverage: 'AC couverts',
    tdd: 'TDD',
    yes: 'oui',
    no: 'non',
    deliverable: 'Livrable',
    noCode: 'sans code',
    supervision: 'Supervision',
    // « Agent `name` »: the field that sets the model and the effort of a subagent.
    agent: 'Agent',
    // Title of the subsection that configures the review of the whole work item.
    workItemReview: 'Revue du chantier',
  },
  review: {
    // First word of the title of a review section in review.md (`## Revue N : <scope> : <date>`).
    heading: 'Revue',
    // Line of a review section giving the reviewed commit (`- Commit revu : <hash>`).
    reviewedCommit: 'Commit revu',
    // Scopes of a review section: slice N, the whole work item, the overall review of an EPIC with
    // an integration branch.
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
    // Reference the dossier of decisions composes, which no document holds: the review of the work item
    // (the heading, then these words).
    ofWorkItem: 'du chantier',
  },
  // Section of a plan that names the one-off proofs.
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
  // Entries of decisions.md written by `atelier move`, `set-tdd` and `set-supervision`: heading words and
  // keywords of their lines.
  decisionEntry: {
    title: 'branche officielle de',
    sliceTdd: 'TDD de la tranche',
    enabled: 'activé',
    disabled: 'désactivé',
    sliceSupervision: 'supervision de la tranche',
    reviewSupervision: 'supervision de la revue du chantier',
    reason: 'Raison',
    consequence: 'Conséquence',
    noBranch: 'aucune branche déclarée',
    // Phrases of the consequence: the old branch still exists, the new one is the official one.
    staleHeader: 'existe encore avec son en-tête périmé ;',
    inProject: 'existe encore dans le projet ;',
    authoritative: 'fait foi',
  },
}

const ENGLISH = {
  sections: {
    FEAT: {
      context: 'Context',
      description: 'Description',
      acceptanceCriteria: 'Acceptance criteria',
      nonFunctional: 'Non-functional',
    },
    FIX: {
      problem: 'Problem',
      reproduction: 'Reproduction',
      probableCause: 'Probable cause',
      proposedSolution: 'Proposed solution',
      nonRegressionCriterion: 'Non-regression criterion',
    },
    REF: {
      scope: 'Scope',
      whyNow: 'Why now',
      currentState: 'Current state',
      nonRegressionProof: 'Non-regression proof',
      strategy: 'Strategy',
      endCriterion: 'Completion criterion',
    },
    TEC: {
      what: 'What',
      why: 'Why',
      verification: 'Verification',
    },
    SPIKE: {
      question: 'Question',
      why: 'Why',
      budget: 'Budget',
      answerCriteria: 'What counts as an answer',
    },
    EPIC: {
      vision: 'Vision',
      why: 'Why',
      globalCriteria: 'Global acceptance criteria',
      frame: 'Ground rules',
      outOfScope: 'Out of scope',
    },
  },
  criteria: FRENCH.criteria,
  process: {
    recommendedConvention: 'recommended convention',
    anyBranch: 'any branch name',
    freeCommits: 'free-form commit subjects',
    companionCommits: 'The documents of the work item are committed in the companion through the CLI',
    documentPath: '<file of the work item>',
    neverThroughGit: 'never through git in the code of the client',
  },
  amendments: 'Amendments',
  amendmentEntries: {
    reopened: 'tests reopened',
    refrozen: 'tests refrozen',
    leftFreeze: 'previous freeze',
    aiMarker: 'Claude',
  },
  slices: 'Slices',
  epicPlan: {
    section: 'Batches',
    columns: {
      order: 'Order',
      workItem: 'Work item',
      lot: 'Batch',
      envisagedType: 'Planned type',
      dependencies: 'Expected dependencies',
      coveredCriteria: 'Global ACs covered',
    },
    none: '—',
  },
  plan: {
    // Header of the table of configuration of a slice.
    columns: { field: 'Field', value: 'Value', detail: 'Detail' },
    coverage: 'ACs covered',
    tdd: 'TDD',
    yes: 'yes',
    no: 'no',
    deliverable: 'Deliverable',
    noCode: 'no code',
    supervision: 'Supervision',
    // « Agent `name` »: the field that sets the model and the effort of a subagent.
    agent: 'Agent',
    // Title of the subsection that configures the review of the whole work item.
    workItemReview: 'Review of the work item',
  },
  review: {
    heading: 'Review',
    reviewedCommit: 'Reviewed commit',
    scopes: {
      slice: 'slice',
      workItem: 'work item',
      overall: 'overall',
    },
    tables: {
      blocking: 'Blocking',
      discuss: 'To discuss',
    },
    columns: {
      point: 'Point',
      file: 'File',
      treatment: 'Resolution',
    },
    treatments: {
      fixed: 'fixed',
      testAdded: 'test added',
      specAmended: 'spec amended',
      acceptedException: 'accepted exception',
      dismissed: 'dismissed',
      postponed: 'postponed',
      requalified: 'reclassified',
      notApplicable: 'not applicable',
    },
    postponedSlice: 'slice',
    markers: {
      resumed: 'carried over',
      formerly: 'ex-',
    },
    empty: 'None',
    contestation: 'Challenge to',
    ofWorkItem: 'of the work item',
  },
  oneOffProofs: 'One-off proofs',
  followUps: {
    section: 'Follow-ups',
    assumedDebt: 'Accepted debt',
    debtAndFollowUps: 'Debt and follow-ups',
    closures: {
      dismissed: 'dismissed',
      done: 'done',
    },
    dateMarker: 'on',
    none: 'None.',
  },
  report: { verdict: 'Verdict', date: 'Date' },
  adr: {
    term: 'ADR',
    fields: {
      date: 'Date',
      decidedOn: 'Decision made on',
      origins: 'Originating work items',
      supersedes: 'Supersedes',
      supersededBy: 'Superseded by',
      status: 'Status',
    },
    sections: { context: 'Context', decision: 'Decision', rejectedAlternatives: 'Rejected alternatives', consequences: 'Consequences' },
    scope: { label: 'Scope', project: 'project' },
    trace: { accepted: 'accepted by', rejected: 'declined by' },
  },
  decisionEntry: {
    title: 'official branch of',
    sliceTdd: 'TDD of slice',
    enabled: 'enabled',
    disabled: 'disabled',
    sliceSupervision: 'supervision of slice',
    reviewSupervision: 'supervision of the work item review',
    reason: 'Reason',
    consequence: 'Consequence',
    noBranch: 'no declared branch',
    staleHeader: 'still exists with its outdated header;',
    inProject: 'still exists in the project;',
    authoritative: 'is authoritative',
  },
}

export const VOCABULARIES = deepFreeze({ fr: FRENCH, en: ENGLISH })

// The vocabulary used when none is given: the French one.
export const VOCABULARY = VOCABULARIES.fr

// Wraps `build` (what a module makes from a vocabulary, such as its regular expressions) so that it
// runs once for each vocabulary: returns `(vocabulary) => result`, memoized by vocabulary object.
export function perVocabulary(build) {
  const built = new WeakMap()
  return (vocabulary) => {
    if (!built.has(vocabulary)) {
      built.set(vocabulary, build(vocabulary))
    }
    return built.get(vocabulary)
  }
}
