// The tabs of the overview page. No import: the page embeds these functions as text (String(fn)), so each one
// stands alone, without free variables.

// Turns the links of each `[data-tabs]` into tabs: only the section of the address is shown, the one that is or
// holds its target, else the first one, without its title, which the tab already says. A bar inside a section
// gives it sub-tabs. The arrows go from a tab to the next in a loop, Home and End to the first and the last,
// Space opens the focused one.
export function startTabs(document) {
  const view = document.defaultView

  function startBar(bar) {
    const tabs = [...bar.querySelectorAll('a')]
    const sections = tabs.map((tab) => document.getElementById(tab.hash.slice(1)))
    const isSubBar = bar.closest('section') !== null
    let openSection = null

    function addressedSection() {
      let section = document.getElementById(view.location.hash.slice(1))?.closest('section')
      while (section && !sections.includes(section)) {
        section = section.parentNode.closest('section')
      }
      return section ?? sections[0]
    }

    function showAddressedSection() {
      openSection = addressedSection()
      tabs.forEach((tab, index) => {
        const selected = sections[index] === openSection
        tab.setAttribute('aria-selected', String(selected))
        tab.setAttribute('tabindex', selected ? '0' : '-1')
        sections[index].hidden = !selected
      })
    }

    function followAddress() {
      const previousSection = openSection
      showAddressedSection()

      // The browser went to the target while its section was still hidden. A sub-tab leaves the page where it
      // is: going to its section would take its own bar off the screen.
      if (openSection !== previousSection && !isSubBar) {
        openSection.scrollIntoView()
      }
      // Following a link takes the focus away from it.
      tabs.find((tab) => tab.hash === view.location.hash)?.focus()
    }

    function openByKey(event) {
      const current = tabs.indexOf(event.target)
      const destinations = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1, ' ': current }
      // With a modifier, the key belongs to the browser: Alt and the left arrow go back.
      const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      if (modified || !Object.hasOwn(destinations, event.key)) {
        return
      }
      event.preventDefault()

      const tab = tabs[(destinations[event.key] + tabs.length) % tabs.length]
      tab.click()
      // The current address sends no `hashchange`.
      tab.focus()
    }

    bar.setAttribute('role', 'tablist')
    tabs.forEach((tab, index) => {
      tab.setAttribute('role', 'tab')
      tab.setAttribute('aria-controls', sections[index].getAttribute('id'))
      sections[index].setAttribute('role', 'tabpanel')
      sections[index].setAttribute('aria-labelledby', tab.getAttribute('id'))
      const title = sections[index].querySelector('h2')
      if (title) {
        title.hidden = true
      }
    })
    bar.addEventListener('keydown', openByKey)
    view.addEventListener('hashchange', followAddress)

    showAddressedSection()
  }

  document.querySelectorAll('[data-tabs]').forEach(startBar)
}
