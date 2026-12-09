import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { embedJson, escapeHtml, renderOverviewPage } from '../lib/overview-page.mjs'
import { decodeEntities, embeddedModel, modelOf, readyItemOf, visibleText, workItemOf } from './helpers-overview-page.mjs'

// Escaping in the page of the overview (FEAT-87 slice 2): every datum of the model goes through one
// HTML escaping utility (text and attributes), the embedded model through one JSON escaping utility.

// A text that breaks out of a script, a tag, an attribute or a JavaScript string if written as is.
const TRAP = `</script><img src=x onerror=alert(1)>"'&\u2028fin`
const trapped = (label) => `${label} ${TRAP}`

// Literal characters that must not remain in the embedded model.
const FORBIDDEN_IN_JSON = ['<', '>', '&', '\u2028', '\u2029']

// A bare `&` (not the start of a character reference).
const BARE_AMPERSAND = /&(?!(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);)/

// A start tag whose attributes are all well formed (name, name="…", name='…' or a plain value):
// an unescaped quote or `<` in an attribute value breaks this form.
const WELL_FORMED_TAG = /^<[a-zA-Z][a-zA-Z0-9-]*(\s+[a-zA-Z_:][a-zA-Z0-9_:.-]*(\s*=\s*("[^"<>]*"|'[^'<>]*'|[^\s"'<>=`]+))?)*\s*\/?>$/

// `html` without the content of the embedded model (between its start tag and its `</script>`).
function withoutEmbeddedModel(html) {
  const content = embeddedModel(html)
  const start = html.indexOf(content)
  return html.slice(0, start) + html.slice(start + content.length)
}

// A model whose title, branch, location, warning, cause, relation target and unavailable reason are trapped.
function trappedModel() {
  return modelOf({
    referenceBranch: trapped('ref'),
    workItems: [
      workItemOf('FEAT-20', { title: trapped('titre'), branch: trapped('branche'), location: trapped('emplacement'), dependsOn: [trapped('cible')] }),
      workItemOf('FIX-23', { title: trapped('clos'), status: 'done', step: 'done', closed: true, awaitingDelivery: true }),
    ],
    relations: [{ source: 'FEAT-20', relation: 'depends-on', target: trapped('cible'), targetKnown: false }],
    ready: {
      ready: [readyItemOf('FEAT-50', { title: trapped('prêt') })],
      blocked: [readyItemOf('FEAT-51', { causes: [{ cause: 'not-found', dependency: trapped('dépendance') }] })],
      wip: { limit: null, count: 0, reached: false },
      warnings: [{ code: 'invalid-wip-limit', value: trapped('avertissement') }, { code: 'unknown-epic', id: trapped('epic') }],
    },
  })
}

describe('escaping utilities of the page', () => {
  it('escapeHtml : ni <, ni >, ni guillemet, ni apostrophe, ni & nu, et le texte décodé est celui donné [FEAT-87 AC-7]', () => {
    for (const text of [TRAP, 'a & b', '&amp;', '"\'<>', '', 'é\u2028\u2029']) {
      const escaped = escapeHtml(text)
      for (const character of ['<', '>', '"', "'"]) {
        assert.ok(!escaped.includes(character), `${JSON.stringify(character)} non échappé dans ${JSON.stringify(escaped)}`)
      }
      assert.doesNotMatch(escaped, BARE_AMPERSAND)
      assert.equal(decodeEntities(escaped), text)
    }
  })

  it('embedJson : ni <, ni >, ni &, ni U+2028, ni U+2029 littéraux, et relu à l’identique par JSON.parse [FEAT-87 AC-7]', () => {
    const value = { title: TRAP, list: ['\u2029', '<!--', '-->', '&amp;'], number: 1, flag: null }
    const embedded = embedJson(value)
    for (const character of FORBIDDEN_IN_JSON) {
      assert.ok(!embedded.includes(character), `${JSON.stringify(character)} littéral dans le JSON embarqué`)
    }
    assert.deepEqual(JSON.parse(embedded), value)
  })
})

describe('page of the overview with trapped texts', () => {
  const model = trappedModel()
  const html = renderOverviewPage(model)

  it('aucun texte piégé n’apparaît non échappé dans le HTML : ni balise injectée, ni script refermé, ni attribut rompu, ni & nu [FEAT-87 AC-7]', () => {
    assert.ok(!html.includes(TRAP))
    assert.doesNotMatch(html, /<img\b/i)
    assert.equal(html.split('</script>').length - 1, 1, 'un seul </script> : celui du modèle embarqué')
    const markup = withoutEmbeddedModel(html)
    for (const tag of markup.match(/<[a-zA-Z][^>]*>/g) ?? []) {
      assert.match(tag, WELL_FORMED_TAG, `balise rompue : ${tag}`)
    }
    assert.doesNotMatch(markup.replace(/<style\b[\s\S]*?<\/style>/gi, ''), BARE_AMPERSAND)
  })

  it('le modèle embarqué ne contient ni <, ni >, ni &, ni U+2028, ni U+2029 littéraux et se relit à l’identique [FEAT-87 AC-7]', () => {
    const embedded = embeddedModel(html)
    for (const character of FORBIDDEN_IN_JSON) {
      assert.ok(!embedded.includes(character), `${JSON.stringify(character)} littéral dans le modèle embarqué`)
    }
    assert.deepEqual(JSON.parse(embedded), model)
  })

  it('la page affichée montre les textes piégés tels qu’écrits [FEAT-87 AC-7]', () => {
    const text = visibleText(html)
    for (const label of ['titre', 'clos', 'branche', 'emplacement', 'ref', 'prêt', 'dépendance', 'avertissement', 'epic']) {
      assert.ok(text.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })

  it('une raison de section non disponible piégée est échappée et montrée telle qu’écrite [FEAT-87 AC-7]', () => {
    const page = renderOverviewPage(modelOf({ unavailable: [{ section: 'ready', reason: trapped('raison') }] }))
    assert.ok(!page.includes(TRAP))
    assert.doesNotMatch(page, /<img\b/i)
    assert.ok(visibleText(page).includes(trapped('raison')))
  })
})
