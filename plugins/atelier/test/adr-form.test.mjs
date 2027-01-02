import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, git, makeRepository, runCli, setHeader } from './helpers.mjs'
import { reviewedAdrRepository as adrRepository, adrRoot, adrText, changedPaths, proposedFolder } from './helpers-adr.mjs'

// Form checks of `atelier adr accept NNNN [--check]`: every check passes before anything is written
// (FEAT-53).

const origins = "- Chantiers d'origine : FEAT-20"
const words = (count) => Array.from({ length: count }, (_, index) => `mot${index}`).join(' ')

// Words of `adrText('0014')` outside the text of « Contexte », counted by hand without the isolated
// punctuation; the refusal message, which gives the length, confirms it.
const WORDS_AROUND_CONTEXT = 25

// Text of an ADR of exactly `count` words, to which isolated punctuation is added.
function punctuatedAdr(count) {
  const punctuation = '| | |\n|---|---|\n- : ; « »'
  return adrText('0014', { body: { Contexte: `${words(count - WORDS_AROUND_CONTEXT)}\n${punctuation}` } })
}

// Accepting 0014 is refused, with the cause named, and nothing written, with and without --check.
function assertRefused(directory, cause, number = '0014') {
  const before = changedPaths(directory)
  for (const options of [['--check'], []]) {
    const result = atelierRun(directory, 'adr', 'accept', number, ...options)
    assert.notEqual(result.status, 0, `${options.join(' ')} accepté : ${result.output}`)
    assert.match(result.output, cause, result.output)
    assert.deepEqual(changedPaths(directory), before, 'rien écrit')
  }
  assert.equal(existsSync(join(directory, 'docs/work-items/FEAT-20-x/decisions.md')), false)
}

describe('atelier adr accept --check', () => {
  it("contrôle la forme sans rien écrire, puis l'acceptation passe [FEAT-53 AC-4]", () => {
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, proposed: { '0014-bonne.md': adrText('0014') } })
    const before = changedPaths(directory)
    atelierOk(directory, 'adr', 'accept', '0014', '--check')
    assert.deepEqual(changedPaths(directory), before)
    assert.match(readFileSync(join(directory, proposedFolder, '0014-bonne.md'), 'utf8'), /^- Date :[ \t]*$/m)
    atelierOk(directory, 'adr', 'accept', '0014')
    assert.ok(existsSync(join(directory, adrRoot, '0014-bonne.md')))
  })

  it("compte au plus 1 500 mots hors commentaires [FEAT-53 AC-4]", () => {
    const directory = adrRepository({ proposed: { '0014-longue.md': adrText('0014', { body: { Contexte: `${words(1400)}\n<!-- ${words(300)} -->` } }) } })
    atelierOk(directory, 'adr', 'accept', '0014', '--check')
  })

  it('accepte 1 500 mots malgré la ponctuation isolée, et refuse le mot suivant [FIX-163 AC-3]', () => {
    atelierOk(adrRepository({ proposed: { '0014-x.md': punctuatedAdr(1500) } }), 'adr', 'accept', '0014', '--check')
    assertRefused(adrRepository({ proposed: { '0014-x.md': punctuatedAdr(1501) } }), /\b1501 mots\b/)
  })
})

describe('atelier adr accept : refus de forme, sans rien écrire', () => {
  it("refuse un ADR sans « Chantiers d'origine » [FEAT-53 AC-4]", () => {
    assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014', { fields: ['- Date :'] }) } }), /Chantiers d'origine/)
  })

  for (const section of ['Contexte', 'Décision', 'Alternatives rejetées', 'Conséquences']) {
    it(`refuse un ADR sans section « ${section} » [FEAT-53 AC-4]`, () => {
      assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014', { body: { [section]: null } }) } }), new RegExp(section))
    })

    it(`refuse une section « ${section} » vide ou faite de commentaires [FEAT-53 AC-4]`, () => {
      assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014', { body: { [section]: '<!-- à écrire\nsur deux lignes -->\n  ' } }) } }), new RegExp(section))
    })
  }

  it('refuse un numéro de titre différent de celui du fichier, ou un titre illisible [FEAT-53 AC-4]', () => {
    assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0015') } }), /0015/)
    assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014').replace('# 0014. ', '# ') } }), /titre/i)
  })

  it('refuse un ADR de plus de 1 500 mots [FEAT-53 AC-4]', () => {
    assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014', { body: { Contexte: words(1600) } }) } }), /1[  ]?500/)
  })

  it('refuse un ADR qui porte une ligne Statut [FEAT-53 AC-4]', () => {
    assertRefused(adrRepository({ proposed: { '0014-x.md': adrText('0014', { fields: ['- Date :', '- Statut : proposée', origins] }) } }), /Statut/)
  })

  it("refuse un numéro porté par un autre fichier de l'arbre courant [FEAT-53 AC-4]", () => {
    assertRefused(adrRepository({ main: { 'docs/adr/0014-deja-acceptee.md': adrText('0014') }, proposed: { '0014-x.md': adrText('0014') } }), /0014-deja-acceptee/)
    assertRefused(adrRepository({ main: { 'docs/adr/superseded/0014-remplacee.md': adrText('0014') }, proposed: { '0014-x.md': adrText('0014') } }), /0014-remplacee/)
    assertRefused(adrRepository({ main: { 'docs/work-items/FEAT-9-x/adr/rejected/0014-rejetee.md': adrText('0014') }, proposed: { '0014-x.md': adrText('0014') } }), /0014-rejetee/)
  })

  it("refuse un numéro porté par un fichier d'une autre branche, locale ou distante [FEAT-53 AC-4]", () => {
    assertRefused(adrRepository({ branches: { 'feat/FEAT-60-x': { 'docs/work-items/FEAT-60-x/adr/0014-ailleurs.md': adrText('0014') } }, proposed: { '0014-x.md': adrText('0014') } }), /0014-ailleurs/)
    const directory = adrRepository({ branches: { 'feat/FEAT-61-x': { 'docs/adr/0014-distante.md': adrText('0014') } }, proposed: { '0014-x.md': adrText('0014') } })
    git(directory, 'update-ref', 'refs/remotes/origin/feat/FEAT-61-x', 'feat/FEAT-61-x')
    git(directory, 'branch', '-q', '-D', 'feat/FEAT-61-x')
    assertRefused(directory, /0014-distante/)
  })

  it("ignore une copie du même numéro dans le dossier adr/ du même chantier sur une autre branche [FEAT-53 AC-4]", () => {
    const directory = adrRepository({ branches: { 'ancienne/FEAT-20': { 'docs/work-items/FEAT-20-x/adr/0014-ancien-slug.md': adrText('0014', { title: 'Ancien titre' }) } }, proposed: { '0014-x.md': adrText('0014') } })
    git(directory, 'update-ref', 'refs/remotes/origin/feat/FEAT-20-x', 'ancienne/FEAT-20')
    atelierOk(directory, 'adr', 'accept', '0014')
    assert.ok(existsSync(join(directory, adrRoot, '0014-x.md')))
  })

  it("refuse un ADR hors du dossier adr/ du chantier actif [FEAT-53 AC-4]", () => {
    assertRefused(adrRepository({ main: { 'docs/work-items/FEAT-9-x/adr/0014-autre-chantier.md': adrText('0014') } }), /0014/)
    assertRefused(adrRepository({ main: { 'docs/work-items/FEAT-20-x/adr/rejected/0014-rejetee.md': adrText('0014') } }), /0014/)
    assertRefused(adrRepository({ main: { 'docs/adr/0014-acceptee.md': adrText('0014') } }), /0014/)
  })

  it('refuse sans chantier actif [FEAT-53 AC-4]', () => {
    const directory = makeRepository('main')
    const result = atelierRun(directory, 'adr', 'accept', '0001')
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /chantier/i, result.output)
    assert.deepEqual(changedPaths(directory), [])
  })

  for (const closed of ['done', 'abandoned']) {
    it(`refuse sur un chantier actif ${closed} [FEAT-53 AC-4]`, () => {
      const directory = adrRepository({ proposed: { '0014-x.md': adrText('0014') } })
      setHeader(directory, 'FEAT-20', { status: closed })
      assertRefused(directory, /FEAT-20/)
    })
  }

  it("refuse en nommant chaque cause quand il y en a plusieurs [FEAT-53 AC-4]", () => {
    const directory = adrRepository({ proposed: { '0014-x.md': adrText('0014', { fields: ['- Date :', '- Statut : proposée'], body: { Conséquences: null } }) } })
    assertRefused(directory, /Chantiers d'origine/)
    const output = atelierRun(directory, 'adr', 'accept', '0014', '--check').output
    for (const cause of [/Statut/, /Conséquences/]) assert.match(output, cause, output)
  })
})

describe("inventaire des branches de l'acceptation (OD6)", () => {
  // Number of git commands run by `atelier adr accept 0014 --check` with `count` other branches, each
  // with its own work item and ADR.
  function gitCalls(count) {
    const branches = Object.fromEntries(Array.from({ length: count }, (_, index) => [`feat/FEAT-${70 + index}-x`, { [`docs/work-items/FEAT-${70 + index}-x/adr/${String(20 + index).padStart(4, '0')}-b.md`]: adrText(String(20 + index).padStart(4, '0')), [`docs/work-items/FEAT-${70 + index}-x/adr/rejected/${String(40 + index).padStart(4, '0')}-r.md`]: adrText('0040') }]))
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, branches, proposed: { '0014-x.md': adrText('0014') } })
    const trace = join(directory, '.git', 'trace.log')
    const result = runCli(directory, ['adr', 'accept', '0014', '--check'], { GIT_TRACE: trace })
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)
    return readFileSync(trace, 'utf8').split('\n').filter((line) => /trace: built-in: git /.test(line)).length
  }

  it("lance le même nombre de commandes git avec 2 et 10 branches (ADR 0001) [FEAT-53 AC-4]", () => {
    assert.equal(gitCalls(10), gitCalls(2))
  })
})

describe('atelier adr accept --check : remplacement (OD17)', () => {
  it("refuse sous --check comme sans, sans rien écrire, un « Remplace » vers un numéro absent ou illisible [FEAT-53 AC-4, AC-5]", () => {
    assertRefused(adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, proposed: { '0014-x.md': adrText('0014', { fields: ['- Date :', origins, '- Remplace : 0099'] }) } }), /0099/)
    assertRefused(adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, proposed: { '0014-x.md': adrText('0014', { fields: ['- Date :', origins, '- Remplace : un'] }) } }), /Remplace/)
  })
})
