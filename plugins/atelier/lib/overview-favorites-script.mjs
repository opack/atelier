// The favorite work items of the overview page, kept by the browser. No import: the page embeds these functions
// as text (String(fn)), so each one stands alone, without free variables.

// Brings to life the stars `[data-favorite]` of `document`: each one says whether its work item is a favorite,
// writes it on its row (`data-filter-favorite`) and on its cell, which sorts the favorites first
// (`data-sort-value`), and on a click changes it, keeps the list and sends `change`.
// The list is kept in `localStorage` as JSON identifiers; a click changes the clicked one only in the list as
// kept then, which another tab of the page may have changed (the other stars are not redrawn). An unreadable
// value is an empty list, an identifier that the page does not show stays in it, and a browser that refuses the
// storage keeps the stars until the page is closed.
export function startFavorites(document) {
  const stars = document.querySelectorAll('[data-favorite]')
  // Without a work item, the storage is not read.
  if (stars.length === 0) {
    return
  }
  const view = document.defaultView
  // Some browsers give every local file the same storage: the key is that of this page.
  const storageKey = 'atelier-favorites:' + view.location.pathname
  let favorites = new Set()
  // Once the browser has refused the storage, what it keeps is behind the list in memory.
  let isRefused = false

  function readFavorites() {
    if (isRefused) {
      return favorites
    }
    let text
    try {
      text = view.localStorage.getItem(storageKey)
    } catch {
      isRefused = true
      return favorites
    }
    try {
      const kept = JSON.parse(text)
      return new Set(Array.isArray(kept) ? kept.filter((id) => typeof id === 'string') : [])
    } catch {
      return new Set()
    }
  }

  function keepFavorites() {
    try {
      view.localStorage.setItem(storageKey, JSON.stringify([...favorites]))
    } catch {
      isRefused = true
    }
  }

  function showStar(star) {
    const chosen = favorites.has(star.getAttribute('data-favorite'))
    star.setAttribute('aria-pressed', String(chosen))
    star.closest('[data-row]').setAttribute('data-filter-favorite', chosen ? 'yes' : '')
    star.closest('td').setAttribute('data-sort-value', chosen ? '0' : '1')
  }

  function toggle(star) {
    const id = star.getAttribute('data-favorite')
    // What the reader sees decides, not the kept list.
    const chooses = star.getAttribute('aria-pressed') !== 'true'
    favorites = readFavorites()
    if (chooses) {
      favorites.add(id)
    } else {
      favorites.delete(id)
    }
    keepFavorites()
    showStar(star)
    star.dispatchEvent(new view.Event('change', { bubbles: true }))
  }

  favorites = readFavorites()
  for (const star of stars) {
    showStar(star)
    star.addEventListener('click', () => toggle(star))
    star.disabled = false
  }
}
