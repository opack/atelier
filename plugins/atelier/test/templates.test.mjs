import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, WORK_ITEM_TYPES, parseFrontMatter, visibleLines } from '../lib/common.mjs'
import { checkSpec } from '../lib/spec.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { template } from './helpers.mjs'

// Parity of the templates: the French ones are in templates/, each English one in templates/en/ under the
// same name. The rule is a plain function of two texts, so that it can be shown failing on fabricated
// examples. Not seen, left to the review: the meaning of the guidance, the order of the sections that have
// neither a number nor a title the CLI reads, and the columns it does not read (tables of the report).

const templatesDirectory = fileURLToPath(new URL('../templates/', import.meta.url))
const templateNames = readdirSync(templatesDirectory).filter((file) => file.endsWith('.md')).map((file) => file.replace(/\.md$/, ''))

// What the CLI reads in each template, given a vocabulary: `starts`, the titles whose first words alone are
// read; `titles`, those read whole; `columns`, the header of its tables; `wordings`, the labels, keywords and
// formats that it reads or replaces elsewhere in the text, `\n` standing for the start of a line and `"` for any
// quotation mark; the padding of the columns of a table is ignored. A template without `wordings` has none but its variables and its header values.
const READ_BY_CLI = {
  adr: {
    titles: ({ adr }) => Object.values(adr.sections),
    wordings: ({ adr: { fields } }) => ['{{NUMBER}}. {{TITLE}}', `\n- ${fields.date} :`, `\n- ${fields.origins} : {{ID}}`, `\n- ${fields.supersedes} :`],
  },
  decisions: { wordings: ({ adr }) => [`\n- ${adr.scope.label} : ${adr.scope.project}, ${adr.term} NNNN`] },
  plan: {
    titles: ({ slices }) => [slices],
    columns: ({ plan }) => Object.values(plan.columns),
    wordings: ({ plan: { coverage, tdd, yes, no, supervision, deliverable, noCode, agent, workItemReview } }) => [
      `\n| ${coverage} | AC-1, AC-2 |`, `\n| ${tdd} | ${yes} |`, `\n| ${tdd} | ${no} |`, `\n| ${supervision} | full |`,
      `\n| ${supervision} | light |`, `\n| ${deliverable} | ${noCode} |`, `\n| ${agent} \`reviewer\` |`, `\n### ${workItemReview}`,
      `"${tdd} : ${yes}"`, `"${tdd} : ${no}"`,
    ],
  },
  'plan-epic': {
    titles: ({ epicPlan }) => [epicPlan.section],
    columns: ({ epicPlan }) => Object.values(epicPlan.columns),
    wordings: ({ epicPlan }) => [`"${epicPlan.columns.workItem}"`],
  },
  process: {
    wordings: ({ adr }) => [
      `\`${DEFAULT_CONFIG.workItemsDir}/`, `\`${DEFAULT_CONFIG.adrDir}/\``, '`.claude/atelier.json`',
      `\`${DEFAULT_CONFIG.branchFormat}\``, `\`${DEFAULT_CONFIG.commitFormat}\``, '`[<ID>]',
      `\`- ${adr.scope.label} : ${adr.scope.project}, ${adr.term} NNNN\``,
    ],
  },
  report: {
    titles: ({ followUps }) => [followUps.assumedDebt, followUps.section],
    wordings: ({ followUps: { closures, dateMarker, none } }) => [
      '\n- F1 :', `"${none}"`,
      ...Object.values(closures).flatMap((closure) => [`\n  - ${closure} ${dateMarker}`, `\`${closure} ${dateMarker}\``]),
    ],
  },
  review: {
    starts: ({ review }) => [`${review.heading} 1 : ${review.scopes.slice} 1 :`],
    titles: ({ review }) => Object.values(review.tables),
    columns: ({ review }) => Object.values(review.columns),
    wordings: ({ review, followUps }) => {
      const { heading, scopes, treatments, markers } = review
      return [
        `\n- ${review.reviewedCommit} :`,
        `"${scopes.slice} N"`, `"${scopes.workItem}"`, `"${scopes.overall}"`,
        `\`## ${heading} 1 : ${scopes.workItem} :`, `\`## ${heading} 1 : ${scopes.slice} 1 :`, `\`## ${heading} 2 : ${scopes.slice} 1 :`,
        `"${review.columns.point}"`, `\`RB2 (${markers.resumed}).`, `\`RB4 (${markers.formerly}RD3).`, `\`${review.empty}\``,
        ...Object.values(treatments), `\`${treatments.postponed} (${review.postponedSlice} N)\``, `\`${treatments.requalified} (RB4)\``,
        `"${followUps.section}"`,
      ]
    },
  },
  ...Object.fromEntries(WORK_ITEM_TYPES.map((type) => [`spec-${type.toLowerCase()}`, {
    starts: ({ sections }) => Object.values(sections[type]),
    titles: ({ amendments }) => [amendments],
    wordings: ({ criteria }) => (criteria[type] ? ['AC-1 :'] : []),
  }])),
}

const cellsOf = (row) => row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())
const isDelimiterRow = (line) => /^\|[\s:|-]+\|$/.test(line.trim())

// A template → its header data, its sections (one per title of any level, after the text before the first
// title), each with its number of comments and of visible lines (neither blank nor in a comment), and the
// header row of its tables, those in a comment included.
function structureOf(text) {
  const { data, body } = parseFrontMatter(text.replace(/\r\n/g, '\n'))
  const lines = body.split('\n')
  const visible = visibleLines(body)
  const sections = [{ level: 0, number: '', title: '', lines: [], visibleCount: 0 }]
  lines.forEach((line, index) => {
    const heading = /^(#{1,6})\s+(?:(\d+)\.\s+)?(.+?)\s*$/.exec(visible[index])
    if (heading) sections.push({ level: heading[1].length, number: heading[2] ?? '', title: heading[3], lines: [], visibleCount: 0 })
    else {
      sections.at(-1).lines.push(line)
      if (visible[index].trim()) sections.at(-1).visibleCount += 1
    }
  })
  return {
    data,
    sections: sections.map((section) => ({ ...section, comments: (section.lines.join('\n').match(/<!--[\s\S]*?-->/g) ?? []).length })),
    tables: lines.filter((line, index) => line.trim().startsWith('|') && isDelimiterRow(lines[index + 1] ?? '')).map((line) => cellsOf(line).join(' | ')),
  }
}

const startsWithWords = (title, words) => title.startsWith(words) && !/^[\p{L}\p{M}\p{N}]/u.test(title.slice(words.length))
const isWhole = (title, words) => title === words

// The problems of the English version of the template `name`, compared with the French one.
function parityProblems(name, frenchText, englishText) {
  const [french, english] = [structureOf(frenchText), structureOf(englishText)]
  const problems = []
  const report = (problem) => problems.push(`${name} : ${problem}`)

  const { language, ...englishData } = english.data
  const keys = (data) => Object.keys(data).sort().join(', ')
  if (keys(englishData) !== keys(french.data)) report(`clés d’en-tête « ${keys(englishData)} », attendu « ${keys(french.data)} »`)
  // Only a spec gives the language of its work item.
  const expectedLanguage = name.startsWith('spec-') ? 'en' : undefined
  if (language !== expectedLanguage) report(`language vaut ${language}, attendu ${expectedLanguage}`)

  if (english.sections.length !== french.sections.length) report(`${english.sections.length - 1} titres, attendu ${french.sections.length - 1}`)
  french.sections.forEach(({ level, number, title, comments, visibleCount }, index) => {
    const other = english.sections[index]
    if (!other) return
    if (other.level !== level || other.number !== number) report(`niveau ou numéro du titre « ${other.title} » différent de celui de « ${title} »`)
    if (other.comments !== comments) report(`${other.comments} commentaires sous « ${other.title} », attendu ${comments}`)
    if (other.visibleCount !== visibleCount) report(`${other.visibleCount} lignes visibles sous « ${other.title} », attendu ${visibleCount}`)
  })

  const { starts = () => [], titles = () => [], columns } = READ_BY_CLI[name]
  for (const [termsOf, matches] of [[starts, startsWithWords], [titles, isWhole]]) {
    const englishTerms = termsOf(VOCABULARIES.en)
    termsOf(VOCABULARIES.fr).forEach((term, index) => {
      const position = french.sections.findIndex(({ title }) => matches(title, term))
      if (position < 0) report(`titre « ${term} » absent du template français`)
      else if (!matches(english.sections[position]?.title ?? '', englishTerms[index])) report(`titre « ${englishTerms[index]} » absent à la place de « ${term} »`)
    })
  }
  if (columns) {
    const [frenchHeader, englishHeader] = [VOCABULARIES.fr, VOCABULARIES.en].map((vocabulary) => columns(vocabulary).join(' | '))
    if (!french.tables.includes(frenchHeader)) report(`colonnes « ${frenchHeader} » absentes du template français`)
    french.tables.forEach((header, index) => {
      if (header === frenchHeader && english.tables[index] !== englishHeader) report(`colonnes « ${english.tables[index]} », attendu « ${englishHeader} »`)
    })
  }
  return problems
}

// `wording` in a text, not followed by the rest of a longer word.
const holds = (text, wording) => text.split(wording).slice(1).some((rest) => !/^[\p{L}\p{M}\p{N}]/u.test(rest))

// What the English version of the template `name` lacks of what the CLI reads or replaces outside the titles
// and the columns: header values, variables, and `wordings`, each in the same section as in the French one.
function wordingProblems(name, frenchText, englishText) {
  const [french, english] = [structureOf(frenchText), structureOf(englishText)]
  const problems = []
  const report = (problem) => problems.push(`${name} : ${problem}`)

  Object.entries(french.data).forEach(([key, value]) => {
    if (english.data[key] !== value) report(`${key} vaut « ${english.data[key]} » dans l’en-tête, attendu « ${value} »`)
  })

  const textsOf = ({ sections }) => sections.map(({ title, lines }) => `\n${title}\n${lines.join('\n')}`.replace(/[«“]\s?|\s?[»”]/g, '"').replace(/ +\|/g, ' |'))
  const [frenchTexts, englishTexts] = [french, english].map(textsOf)
  const variablesOf = (text = '') => (text.match(/\{\{.*?\}\}/g) ?? []).join(', ')
  frenchTexts.forEach((text, index) => {
    const [found, expected] = [englishTexts[index], text].map(variablesOf)
    if (found !== expected) report(`variables « ${found} » sous « ${french.sections[index].title} », attendu « ${expected} »`)
  })

  const { wordings = () => [] } = READ_BY_CLI[name]
  const englishWordings = wordings(VOCABULARIES.en)
  wordings(VOCABULARIES.fr).forEach((wording, position) => {
    const places = frenchTexts.flatMap((text, index) => (holds(text, wording) ? [index] : []))
    if (!places.length) report(`« ${wording.trim()} » absent du template français`)
    places.filter((index) => !holds(englishTexts[index] ?? '', englishWordings[position]))
      .forEach((index) => report(`« ${englishWordings[position].trim()} » absent sous « ${french.sections[index].title} », à la place de « ${wording.trim()} »`))
  })
  return problems
}

// Text of a template as it is on the disk: the `template` of the helpers replaces its variables.
const rawTemplate = (name) => readFileSync(join(templatesDirectory, `${name}.md`), 'utf8')

// The problems that `problemsOf` finds in the English versions of the templates.
const problemsOfTemplates = (problemsOf) => templateNames.flatMap((name) => (existsSync(join(templatesDirectory, 'en', `${name}.md`))
  ? problemsOf(name, rawTemplate(name), rawTemplate(`en/${name}`))
  : [`${name} : version anglaise absente`]))

describe('templates in English', () => {
  it('chaque template a une version anglaise de même structure, avec les titres et les colonnes que lit la CLI [FEAT-62 AC-7]', () => {
    assert.deepEqual(Object.keys(READ_BY_CLI).sort(), [...templateNames].sort(), 'ce que la CLI lit est déclaré pour chaque template')
    assert.deepEqual(problemsOfTemplates(parityProblems), [])
  })

  it('chaque version anglaise porte les libellés, les mots-clés, les variables et les valeurs d’en-tête que la CLI lit ou remplace [FEAT-62 AC-7]', () => {
    assert.deepEqual(problemsOfTemplates(wordingProblems), [])
  })

  it('une spec anglaise tout juste créée est incomplète sur les mêmes sections que la française [FEAT-62 AC-7]', () => {
    for (const type of WORK_ITEM_TYPES) {
      const name = `spec-${type.toLowerCase()}`
      const [french, english] = [VOCABULARIES.fr, VOCABULARIES.en].map(({ sections }) => Object.values(sections[type]))
      const inEnglish = (problem) => problem.replace(/^Section « (.+?) »/, (_, title) => `Section « ${english[french.indexOf(title)]} »`)
      assert.deepEqual(checkSpec(template(`en/${name}`)), checkSpec(template(name)).map(inEnglish), type)
    }
  })
})

describe('parity rule on fabricated templates', () => {
  // The terms are written in full, never taken from the vocabulary.
  const specs = [
    '---\nid: X\ntype: TEC\nbranch:\n---\n\n# X\n\n<!-- Règle. -->\n\n## 1. Quoi\n<!-- a -->\n\n## 2. Pourquoi\n<!-- b -->\n\n## 3. Périmètre\n\n## 4. Vérification\n<!-- c -->\n\n## Amendements\n',
    '---\nid: X\ntype: TEC\nlanguage: en\nbranch:\n---\n\n# X\n\n<!-- Rule. -->\n\n## 1. What changes\n<!-- a -->\n\n## 2. Why\n<!-- b -->\n\n## 3. Scope\n\n## 4. Verification\n<!-- c -->\n\n## Amendments\n',
  ]
  const reviews = [
    '# Revue : X\n\n## Revue 1 : tranche 1 : 2026-12-10\n- Base :\n\n### Bloquant\n| Point | Fichier | Traitement |\n|---|---|---|\n\n### À discuter\n| Point | Fichier | Traitement |\n|---|---|---|\n',
    '# Review : X\n\n## Review 1 : slice 1 : 2026-12-10\n- Base :\n\n### Blocking\n| Point | File | Resolution |\n|---|---|---|\n\n### To discuss\n| Point | File | Resolution |\n|---|---|---|\n',
  ]
  const plans = [
    '# Plan : X\n\n## Lots\n<!-- Un lot.\n| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|\n-->\n',
    '# Plan : X\n\n## Batches\n<!-- A batch.\n| Order | Work item | Batch | Planned type | Expected dependencies | Global ACs covered |\n|---|---|---|---|---|---|\n-->\n',
  ]

  const spikes = [
    '---\nid: {{ID}}\ntype: SPIKE\nstatus: draft  # brouillon par défaut\n---\n\n# {{ID}} {{TITLE}}\n',
    '---\nid: {{ID}}\ntype: SPIKE\nlanguage: en\nstatus: draft  # draft by default\n---\n\n# {{ID}} {{TITLE}}\n',
  ]
  const adrs = [
    "# {{NUMBER}}. {{TITLE}}\n\n- Date :\n- Chantiers d'origine : {{ID}}\n<!-- Facultatif :\n- Remplace : NNNN -->\n\n## Contexte\n",
    '# {{NUMBER}}. {{TITLE}}\n\n- Date :\n- Originating work items : {{ID}}\n<!-- Optional :\n- Supersedes : NNNN -->\n\n## Context\n',
  ]
  const slicePlans = [
    '# Plan : {{ID}}\n\n## Tranches\n<!-- Sans test : « TDD : non » ; « TDD : oui » exige un AC.\n### 1. <tranche>\n| Champ            | Valeur     | Détail |\n|------------------|------------|--------|\n| AC couverts      | AC-1, AC-2 |        |\n| TDD              | oui        |        |\n| Supervision      | full       |        |\n| Agent `reviewer` | `opus`     | raison |\n### 2. <tranche>\n| Champ | Valeur | Détail |\n|---|---|---|\n| TDD | non | raison |\n| Supervision | light | raison |\n| Livrable | sans code | |\n### Revue du chantier\n| Champ | Valeur | Détail |\n|---|---|---|\n| Agent `reviewer` | `high` | raison |\n-->\n\n## Risques\n',
    '# Plan : {{ID}}\n\n## Slices\n<!-- No test: “TDD : no”; “TDD : yes” needs an AC.\n### 1. <slice>\n| Field            | Value      | Detail |\n|------------------|------------|--------|\n| ACs covered      | AC-1, AC-2 |        |\n| TDD              | yes        |        |\n| Supervision      | full       |        |\n| Agent `reviewer` | `opus`     | reason |\n### 2. <slice>\n| Field | Value | Detail |\n|---|---|---|\n| TDD | no | reason |\n| Supervision | light | reason |\n| Deliverable | no code | |\n### Review of the work item\n| Field | Value | Detail |\n|---|---|---|\n| Agent `reviewer` | `high` | reason |\n-->\n\n## Risks\n',
  ]
  const reports = [
    '# Bilan : {{ID}}\n\n## 7. Suites\n<!-- « Aucune. » s’il n’y en a pas.\n- F1 : une suite.\n  - faite le AAAA-MM-JJ : par quoi.\n  - écartée le AAAA-MM-JJ : pourquoi.\nFermée par `faite le` ou `écartée le`. -->\n',
    '# Report : {{ID}}\n\n## 7. Follow-ups\n<!-- “None.” when there is none.\n- F1 : a follow-up.\n  - done on YYYY-MM-DD : by what.\n  - dismissed on YYYY-MM-DD : why.\nClosed by `done on` or `dismissed on`. -->\n',
  ]

  it('une version anglaise fidèle n’a aucun problème [FEAT-62 AC-7]', () => {
    assert.deepEqual(parityProblems('spec-tec', ...specs), [])
    assert.deepEqual(parityProblems('review', ...reviews), [])
    assert.deepEqual(parityProblems('plan-epic', ...plans), [])
    assert.deepEqual(parityProblems('plan', ...slicePlans), [])
    for (const [name, versions] of [['spec-spike', spikes], ['adr', adrs], ['plan', slicePlans], ['report', reports]]) {
      assert.deepEqual(wordingProblems(name, ...versions), [], name)
    }
  })

  // Each gap: [template, its two versions, text of the English one, its replacement, expected problem].
  const assertGapsReported = (problemsOf, gaps) => {
    for (const [name, [french, english], from, to, expected] of gaps) {
      const changed = english.replace(from, to)
      const label = `${from} → ${to}`
      assert.notEqual(changed, english, label)
      const problems = problemsOf(name, french, changed)
      assert.ok(problems.some((problem) => expected.test(problem)), `${label}\n${problems.join('\n')}`)
    }
  }

  it('chaque écart de structure, de titre ou de colonne est signalé [FEAT-62 AC-7]', () => {
    assertGapsReported(parityProblems, [
      ['spec-tec', specs, 'branch:\n', '', /clés d’en-tête/],
      ['spec-tec', specs, 'branch:\n', 'branch:\nsource:\n', /clés d’en-tête/],
      ['spec-tec', specs, 'language: en\n', '', /language/],
      ['spec-tec', specs, '## 3. Scope\n\n', '', /titres, attendu/],
      ['spec-tec', specs, '## 3. Scope', '## 5. Scope', /niveau ou numéro/],
      ['spec-tec', specs, '## 3. Scope', '### 3. Scope', /niveau ou numéro/],
      ['spec-tec', specs, '<!-- Rule. -->', '', /commentaires/],
      ['spec-tec', specs, '<!-- b -->\n\n## 3. Scope', '\n## 3. Scope\n<!-- b -->', /commentaires/],
      ['spec-tec', specs, '1. What changes\n<!-- a -->\n\n## 2. Why', '1. Why\n<!-- a -->\n\n## 2. What changes', /titre « What » absent/],
      ['spec-tec', specs, 'What changes', 'Whatever changes', /titre « What » absent/],
      ['spec-tec', specs, 'Verification', 'Vérification', /titre « Verification » absent/],
      ['spec-tec', specs, 'Amendments', 'Amendments made', /titre « Amendments » absent/],
      ['review', reviews, 'slice 1', 'tranche 1', /titre « Review 1 : slice 1 : » absent/],
      ['review', reviews, 'To discuss', 'To discuss later', /titre « To discuss » absent/],
      ['review', reviews, /Resolution(?=[^R]*$)/, 'Treatment', /colonnes/],
      ['plan-epic', plans, 'Work item', 'Chantier', /colonnes/],
      ['plan-epic', plans, '<!-- A batch.\n', '<!-- A batch. -->\n', /lignes visibles sous « Batches »/],
      ['review', reviews, '- Base :\n', '', /lignes visibles sous « Review 1/],
      ['plan', slicePlans, '| Field | Value | Detail |', '| Field | Value | Détail |', /colonnes « Field \| Value \| Détail »/],
    ])
  })

  it('chaque libellé, mot-clé, variable ou valeur d’en-tête différent est signalé [FEAT-62 AC-7]', () => {
    assertGapsReported(wordingProblems, [
      ['spec-spike', spikes, 'status: draft', 'status: brouillon', /status vaut « brouillon »/],
      ['spec-spike', spikes, 'status: draft', 'status:', /status vaut «  »/],
      ['spec-spike', spikes, '# {{ID}} {{TITLE}}', '# {{ID}} {{NAME}}', /variables « {{ID}}, {{NAME}} »/],
      ['adr', adrs, 'items : {{ID}}', 'items :', /variables « {{NUMBER}}, {{TITLE}} »/],
      ['adr', adrs, '{{NUMBER}}. ', '{{NUMBER}} ', /« {{NUMBER}}\. {{TITLE}} » absent/],
      ['adr', adrs, 'Originating work items', 'Original work items', /« - Originating work items : {{ID}} » absent/],
      ['adr', adrs, '- Date :', 'Date :', /« - Date : » absent/],
      ['adr', adrs, '- Supersedes', '- Remplace', /« - Supersedes : » absent/],
      ['plan', slicePlans, 'ACs covered', 'Covered ACs', /« \| ACs covered \| AC-1, AC-2 \| » absent/],
      ['plan', slicePlans, '| yes ', '| oui ', /« \| TDD \| yes \| » absent/],
      ['plan', slicePlans, '| full ', '| complete ', /« \| Supervision \| full \| » absent/],
      ['plan', slicePlans, '“TDD : yes”', '“TDD : oui”', /« "TDD : yes" » absent/],
      ['plan', slicePlans, '| no code |', '| without code |', /« \| Deliverable \| no code \| » absent/],
      ['plan', slicePlans, /Agent/g, 'Subagent', /« \| Agent `reviewer` \| » absent/],
      ['plan', slicePlans, 'Review of the work item', 'Revue du chantier', /« ### Review of the work item » absent/],
      ['plan', slicePlans, /(<!--[^]*-->)(\n\n## Risks\n)/, '$2$1', /absent sous « Tranches »/],
      ['report', reports, '“None.”', '“Nothing.”', /« "None\." » absent/],
      ['report', reports, '  - done on', '- done on', /« - done on » absent/],
      ['report', reports, '`dismissed on`', '`dismissed only`', /« `dismissed on` » absent/],
      ['report', reports, '  - done on', '  - done once', /« - done on » absent/],
    ])
  })
})
