import assert from 'node:assert/strict'

// The selectors of the small document of helpers-overview-dom.mjs: tag, #id, .class, [name], [name="value"],
// [name^="value"], combined, with spaces (descendants) and commas. Any other one fails and is named.

const COMPOUND = /^(?:[a-z][\w-]*)?(?:#[\w-]+|\.[\w-]+|\[[\w-]+(?:\^?="[^"]*")?\])*$/i

function matchesPart(element, part) {
  if (part.startsWith('#')) {
    return element.getAttribute('id') === part.slice(1)
  }
  if (part.startsWith('.')) {
    return (element.getAttribute('class') ?? '').split(/\s+/).includes(part.slice(1))
  }
  if (part.startsWith('[')) {
    const [, name, operator, value] = /^\[([\w-]+)(?:(\^?=)"([^"]*)")?\]$/.exec(part)
    if (operator === '^=') {
      return element.getAttribute(name)?.startsWith(value) ?? false
    }
    return value === undefined ? element.hasAttribute(name) : element.getAttribute(name) === value
  }
  return element.localName === part
}

function matchesCompound(element, compound) {
  assert.match(compound, COMPOUND, `sélecteur « ${compound} » pas offert par le document de test (helpers-overview-selectors.mjs)`)
  return compound.match(/^[a-z][\w-]*|#[\w-]+|\.[\w-]+|\[[^\]]*\]/gi).every((part) => matchesPart(element, part))
}

// Whether `element` matches the last compound, and its ancestors the others, from the nearest to the farthest.
function matchesDescendant(element, compounds) {
  const others = compounds.slice(0, -1)
  if (!matchesCompound(element, compounds.at(-1))) {
    return false
  }

  for (let ancestor = element.parentNode; ancestor && others.length; ancestor = ancestor.parentNode) {
    if (matchesCompound(ancestor, others.at(-1))) {
      others.pop()
    }
  }
  return others.length === 0
}

// Whether `element` matches `selector`.
export function matches(element, selector) {
  const alternatives = selector.split(/,(?![^[]*\])/)
  return alternatives.some((alternative) => matchesDescendant(element, alternative.trim().split(/\s+(?![^[]*\])/)))
}
