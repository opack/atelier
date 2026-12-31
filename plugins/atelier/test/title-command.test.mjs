import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  atSliceTwo, commit, commitSpec, epicPlan, git, implementedSlice, makeRepository, makeSlicedRepository, planNotAccepted, pointTo, setHeader, tracedSlice,
  temporaryDirectory, workItemDirectoryOf, writeWorkItem,
} from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, configDirectory, writeRegistry } from './helpers-companion.mjs'
import { epicPlanIn } from './helpers-language.mjs'
import { threeSlices } from './helpers.mjs'
import { withUnknownField, writePlan } from './helpers-plan-unreadable.mjs'

// `atelier title`: the title of the active work item, rendered with the format of the option or of the argument.

const OPTION = 'CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT'

// The default value of the option.
const DEFAULT_FORMAT = '{?[E{epic}{? L{lot}}] }{id} {progress} · {title}'

// Every placeholder of the table of the spec, each after its name, so that an empty one shows.
const ALL_PLACEHOLDERS = 'id={id};title={title};type={type};epic={epic};epic_id={epic_id};lot={lot};slice={slice};slices={slices};progress={progress};step={step};branch={branch}'

// `atelier title <cliArguments>` in `directory`, the option set to `option` (absent when undefined), with a
// registry of companions of its own (never the one of the machine).
function title(directory, { option, configDir = configDirectory() } = {}, ...cliArguments) {
  return atelierWithEnv(directory, { [OPTION]: option, CLAUDE_CONFIG_DIR: configDir }, 'title', ...cliArguments)
}

// The title printed by a successful run.
function titleOk(directory, options, ...cliArguments) {
  const run = title(directory, options, ...cliArguments)
  assert.equal(run.status, 0, run.output)
  assert.equal(run.stderr, '', run.stderr)
  return run.stdout.trim()
}

// A run that prints nothing at all and exits with code 0.
function assertSilent(run, label) {
  assert.equal(run.status, 0, `${label} : ${run.output}`)
  assert.equal(run.output, '', `${label} : ${run.output}`)
}

// FEAT-20 in slice 2 of 3, tests first, child of EPIC-5 (signed, planned, without the « Chantier » column).
function childInSliceTwo() {
  const { directory } = atSliceTwo({ header: { rel_parent: 'EPIC-5' } })
  writeWorkItem(directory, { id: 'EPIC-5', relations: { branch: '' }, files: epicPlan })
  commitSpec(directory)
  return directory
}

// A repository on `branch` (created from main) holding the given work items, committed.
function repositoryOn(branch, specs) {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', branch)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): specs')
  return directory
}

describe('title of the active work item', () => {
  it('chaque placeholder vaut la donnée du chantier actif, {lot} vide pour un enfant absent du plan de son EPIC [FEAT-107 AC-3]', () => {
    assert.equal(
      titleOk(childInSliceTwo(), {}, ALL_PLACEHOLDERS),
      'id=FEAT-20;title=Essai FEAT-20;type=FEAT;epic=5;epic_id=EPIC-5;lot=;slice=2;slices=3;progress=2/3;step=tests;branch=feat/FEAT-20-x',
    )
  })

  it('sans parent EPIC et sans plan, les placeholders de l’EPIC et des tranches sont vides, {progress} vaut l’étape [FEAT-107 AC-3]', () => {
    assert.equal(
      titleOk(makeSlicedRepository({ plan: null, header: planNotAccepted }), {}, ALL_PLACEHOLDERS),
      'id=FEAT-20;title=Essai FEAT-20;type=FEAT;epic=;epic_id=;lot=;slice=;slices=;progress=plan;step=plan;branch=feat/FEAT-20-x',
    )
  })

  it('{step} suit l’étape du chantier actif : spec, tests, review, lots [FEAT-107 AC-3]', () => {
    const draft = makeSlicedRepository()
    setHeader(draft, 'FEAT-20', { status: 'draft' })
    assert.equal(titleOk(draft, {}, '{step}'), 'spec', 'brouillon')
    assert.equal(titleOk(atSliceTwo().directory, {}, '{step}'), 'tests', 'tests d’abord')
    assert.equal(titleOk(tracedSlice({ slice: 2 }).directory, {}, '{step} {progress}'), 'review 2/3', 'tranche implémentée')
    const epic = makeRepository('main')
    git(epic, 'switch', '-q', '-c', 'epic/EPIC-5-x')
    writeWorkItem(epic, { id: 'EPIC-5', files: epicPlan })
    commitSpec(epic)
    pointTo(epic, 'EPIC-5')
    assert.equal(titleOk(epic, {}, '{step} {progress}'), 'lots lots', 'EPIC planifié')
  })

  it('en revue du chantier, {slice} et {slices} sont vides et {progress} vaut review [FEAT-107 AC-3]', () => {
    const { directory } = implementedSlice({ slice: 'work-item', extra: { last_slice: '3' } })
    assert.equal(titleOk(directory, {}, 'slice={slice};slices={slices};progress={progress}'), 'slice=;slices=;progress=review')
  })

  it('un chantier clos désigné par le pointeur, arrêté en tranche 2, donne done ou abandoned sans numéro de tranche [FEAT-107 AC-3]', () => {
    for (const status of ['done', 'abandoned']) {
      const { directory } = atSliceTwo()
      setHeader(directory, 'FEAT-20', { status })
      assert.equal(titleOk(directory, {}, 'slice={slice};slices={slices};progress={progress};step={step}'), `slice=;slices=;progress=${status};step=${status}`, status)
    }
  })

  it('le format par défaut rend [E<n>] pour un enfant absent du plan de son EPIC, sans crochets ni espace en tête sans parent [FEAT-107 AC-2]', () => {
    assert.equal(titleOk(childInSliceTwo()), '[E5] FEAT-20 2/3 · Essai FEAT-20')
    assert.equal(titleOk(atSliceTwo().directory), 'FEAT-20 2/3 · Essai FEAT-20')
  })
})

describe('format of the title command', () => {
  it('sans argument, rend le format de l’option, ou le format par défaut si l’option est absente ou vide [FEAT-107 AC-7]', () => {
    const directory = childInSliceTwo()
    assert.equal(titleOk(directory, { option: '{id} {step}' }), 'FEAT-20 tests', 'option')
    assert.equal(titleOk(directory, { option: undefined }), '[E5] FEAT-20 2/3 · Essai FEAT-20', 'option absente')
    assert.equal(titleOk(directory, { option: '' }), '[E5] FEAT-20 2/3 · Essai FEAT-20', 'option vide')
    assert.equal(titleOk(directory, { option: undefined }), titleOk(directory, {}, DEFAULT_FORMAT), 'valeur par défaut de l’option')
  })

  it('un format en argument l’emporte sur l’option [FEAT-107 AC-7]', () => {
    assert.equal(titleOk(atSliceTwo().directory, { option: '{title}' }, '{type}:{id}'), 'FEAT:FEAT-20')
  })

  it('n’affiche rien, code 0, avec le format off ou vide en argument, ou l’option à off [FEAT-107 AC-7]', () => {
    const { directory } = atSliceTwo()
    assertSilent(title(directory, { option: '{id}' }, 'off'), 'argument off')
    assertSilent(title(directory, { option: '{id}' }, ''), 'argument vide')
    assertSilent(title(directory, { option: 'off' }), 'option off')
  })

  it('un format invalide, en argument ou dans l’option, sort en erreur en nommant le problème, sans titre [FEAT-107 AC-6]', () => {
    const { directory } = atSliceTwo()
    const cases = [
      ['{inconnu}', /inconnu/],
      ['{?{id}', /position 1\b/],
      ['{id} }', /position 6\b/],
      ['{id} {}', /position 6\b/],
      ['{id} {?}', /position 6\b/],
    ]
    for (const [format, named] of cases) {
      const run = title(directory, {}, format)
      assert.notEqual(run.status, 0, `${format} : ${run.output}`)
      assert.equal(run.stdout, '', `${format} : ${run.stdout}`)
      assert.match(run.stderr, named, format)
    }
    const fromOption = title(directory, { option: '{inconnu}' })
    assert.notEqual(fromOption.status, 0, fromOption.output)
    assert.equal(fromOption.stdout, '', fromOption.stdout)
    assert.match(fromOption.stderr, /inconnu/)
  })
})

describe('title without a usable work item', () => {
  it('n’affiche rien, code 0, sans chantier actif [FEAT-107 AC-7]', () => {
    assertSilent(title(repositoryOn('dev', [{ id: 'FEAT-1', relations: { branch: '' } }])), 'sans chantier actif')
  })

  it('n’affiche rien, code 0, avec plusieurs chantiers candidats [FEAT-107 AC-7]', () => {
    assertSilent(title(repositoryOn('dev', [{ id: 'FEAT-1' }, { id: 'FEAT-2' }])), 'plusieurs candidats')
  })

  it('n’affiche rien, code 0, avec un pointeur vers un chantier sans spec [FEAT-107 AC-7]', () => {
    const directory = repositoryOn('dev', [])
    const folder = workItemDirectoryOf(directory, 'FEAT-11')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'plan.md'), '# Plan\n')
    pointTo(directory, 'FEAT-11')
    assertSilent(title(directory), 'pointeur sans spec')
  })

  it('n’affiche rien, code 0, avec un compagnon inutilisable [FEAT-107 AC-7]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, { 'github.com/client/app': join(temporaryDirectory('atelier-gone-'), 'app-atelier') })
    assertSilent(title(clientWithDecoys(), { configDir }), 'compagnon inutilisable')
  })
})

describe('session_title_format option', () => {
  it('plugin.json déclare l’option session_title_format, de type string, avec le format par défaut, sans liste de valeurs [FEAT-107 AC-17]', () => {
    const manifest = JSON.parse(readFileSync(fileURLToPath(new URL('../.claude-plugin/plugin.json', import.meta.url)), 'utf8'))
    const option = manifest.userConfig?.session_title_format
    assert.ok(option, 'option absente de userConfig')
    assert.equal(option.type, 'string')
    assert.equal(option.default, DEFAULT_FORMAT)
    assert.equal('options' in option, false)
  })
})

describe('title: implemented slice of a child of an EPIC, invalid format without an active work item', () => {
  it('un enfant d’EPIC dont la tranche est implémentée rend l’EPIC, la tranche et review [FEAT-107 AC-3]', () => {
    const { directory } = tracedSlice({ slice: 2, extra: { rel_parent: 'EPIC-5' } })
    writeWorkItem(directory, { id: 'EPIC-5', relations: { branch: '' }, files: epicPlan })
    commitSpec(directory)
    assert.equal(titleOk(directory, {}, '{epic_id} {step} {progress}'), 'EPIC-5 review 2/3')
    assert.equal(titleOk(directory), '[E5] FEAT-20 2/3 · Essai FEAT-20')
  })

  it('un format invalide sort en erreur même sans chantier actif [FEAT-107 AC-6]', () => {
    const run = title(repositoryOn('dev', [{ id: 'FEAT-1', relations: { branch: '' } }]), {}, '{inconnu}')
    assert.notEqual(run.status, 0, run.output)
    assert.equal(run.stdout, '', run.stdout)
    assert.match(run.stderr, /inconnu/)
  })
})

// The plan of an EPIC whose « Lots » table cites, in its « Chantier » column, the identifiers of each
// entry of `cells` (one lot per entry, in order 1, 2…), as FEAT-108 writes it.
function lotsPlan(epicId, cells) {
  const rows = cells.map((cell, index) => `| ${index + 1} | ${cell} | lot ${index + 1} | FEAT | — | AC-${index + 1} |`)
  return {
    'plan.md': [
      `# Plan : ${epicId} Titre`, '', '## Lots',
      '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |', '|---|---|---|---|---|---|',
      ...rows, '',
    ].join('\n'),
  }
}

// FEAT-20 in slice 2 of 3, child of EPIC-55 whose plan has the lots `cells`.
function childOfLots(cells) {
  const { directory } = atSliceTwo({ header: { rel_parent: 'EPIC-55' } })
  writeWorkItem(directory, { id: 'EPIC-55', relations: { branch: '' }, files: lotsPlan('EPIC-55', cells) })
  commitSpec(directory)
  return directory
}

describe('title: lot of a child in the plan of its EPIC', () => {
  it('le format par défaut rend l’EPIC et le lot d’un enfant cité dans une cellule à plusieurs identifiants, dont un qui commence par le sien [FEAT-107 AC-1]', () => {
    const directory = childOfLots(['FEAT-6', 'FEAT-200', 'FEAT-7', '', 'FEAT-8', 'FEAT-201, FEAT-200, FEAT-20'])
    assert.equal(titleOk(directory), '[E55 L6] FEAT-20 2/3 · Essai FEAT-20')
    assert.equal(titleOk(directory, {}, '{lot}'), '6')
  })

  it('un enfant que la colonne « Chantier » ne cite qu’en préfixe d’un autre identifiant n’a pas de lot : le groupe du lot disparaît [FEAT-107 AC-2, AC-3]', () => {
    const directory = childOfLots(['FEAT-200', 'FEAT-2, FEAT-201'])
    assert.equal(titleOk(directory, {}, 'lot={lot}'), 'lot=')
    assert.equal(titleOk(directory), '[E55] FEAT-20 2/3 · Essai FEAT-20')
  })

  it('un enfant cité par deux lots prend le premier du tableau [FEAT-107 AC-3]', () => {
    assert.equal(titleOk(childOfLots(['FEAT-6', 'FEAT-7', 'FEAT-20', 'FEAT-8', 'FEAT-9, FEAT-20']), {}, '{lot}'), '3')
  })

  it('{lot} se lit dans le plan de l’arbre courant, modifications non commitées comprises [FEAT-107 AC-3]', () => {
    const directory = childOfLots(['FEAT-20', ''])
    const planPath = join(workItemDirectoryOf(directory, 'EPIC-55'), 'plan.md')
    writeFileSync(planPath, lotsPlan('EPIC-55', ['', 'FEAT-20'])['plan.md'])
    assert.equal(titleOk(directory, {}, '{lot}'), '2')
  })

  it('{lot} se lit dans le plan d’un EPIC anglais, le chantier étant en français [FEAT-62 AC-9]', () => {
    const { directory } = atSliceTwo({ header: { rel_parent: 'EPIC-55' } })
    writeWorkItem(directory, { id: 'EPIC-55', relations: { branch: '', language: 'en' }, files: { 'plan.md': epicPlanIn('en', ['FEAT-6', 'FEAT-20']) } })
    commitSpec(directory)
    assert.equal(titleOk(directory, {}, '{lot}'), '2')
  })

  it('{lot} est vide quand l’EPIC parent n’a pas de plan [FEAT-107 AC-3]', () => {
    const { directory } = atSliceTwo({ header: { rel_parent: 'EPIC-55' } })
    writeWorkItem(directory, { id: 'EPIC-55', relations: { branch: '' } })
    commitSpec(directory)
    assert.equal(titleOk(directory, {}, 'epic={epic};lot={lot}'), 'epic=55;lot=')
  })
})

describe('title of a work item that cannot be read', () => {
  const PLACEHOLDERS = 'id={id};title={title};epic={epic};lot={lot};slice={slice};slices={slices}'

  // FEAT-20 in slice 2 of 3, cited by the first lot of EPIC-55, the spec of one of them (`id`) having the header `values`.
  function childWith(id, values) {
    const directory = childOfLots(['FEAT-20'])
    setHeader(directory, id, values)
    return directory
  }

  it('un chantier actif illisible garde son identifiant, son titre et son EPIC, sans tranche [FEAT-62 AC-4, AC-13]', () => {
    for (const values of [{ language: 'de' }, { slice: 'chantier' }]) {
      const label = JSON.stringify(values)
      assert.equal(titleOk(childWith('FEAT-20', values), {}, PLACEHOLDERS), 'id=FEAT-20;title=Essai FEAT-20;epic=55;lot=1;slice=;slices=', label)
    }
  })

  it('un chantier actif dont le plan est illisible garde son identifiant, son titre et son EPIC, sans tranche [FEAT-134 AC-7]', () => {
    const directory = childOfLots(['FEAT-20'])
    writePlan(directory, 'FEAT-20', withUnknownField(threeSlices))
    assert.equal(titleOk(directory, {}, PLACEHOLDERS), 'id=FEAT-20;title=Essai FEAT-20;epic=55;lot=1;slice=;slices=')
  })

  it('un EPIC parent illisible laisse {lot} vide, le reste du titre se lit [FEAT-62 AC-4]', () => {
    const directory = childWith('EPIC-55', { language: 'de' })
    assert.equal(titleOk(directory, {}, PLACEHOLDERS), 'id=FEAT-20;title=Essai FEAT-20;epic=55;lot=;slice=2;slices=3')
  })
})
