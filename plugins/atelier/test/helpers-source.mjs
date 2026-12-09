// Small reader of JS sources, shared by the architecture tests (REF-34, TEC-39): it tells comments,
// strings, template parts, regular expression literals and code apart; it is not a full JS parser.
const REGEX_KEYWORDS = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'])
const WORD = /[\p{L}\p{N}_$]/u

// source → tokens { type: 'comment' | 'string' | 'template' | 'regex' | 'code', text, line (1-based, start of the token), start (offset of the token in the source) }. `template` is a
// static part of a template literal; the code of its ${…} expressions is read like any other code.
function readSource(source) {
  const tokens = []
  let i = 0
  let previous = null // last significant token: { kind: 'word' | 'punct' | 'value', text }
  // Incremental: tokens start in increasing order, so counting resumes from the last position.
  let linePosition = 0
  let lineNumber = 1
  const lineAt = (index) => {
    for (; linePosition < index; linePosition++) if (source[linePosition] === '\n') lineNumber++
    return lineNumber
  }
  const push = (type, text, start) => tokens.push({ type, text, line: lineAt(start), start })
  const readQuoted = (quote) => {
    const start = ++i
    while (i < source.length && source[i] !== quote && source[i] !== '\n') i += source[i] === '\\' ? 2 : 1
    push('string', source.slice(start, i), start)
    i++
    previous = { kind: 'value' }
  }
  const readTemplate = () => {
    let start = ++i
    while (i < source.length && source[i] !== '`') {
      if (source[i] === '\\') i += 2
      else if (source[i] === '$' && source[i + 1] === '{') {
        push('template', source.slice(start, i), start)
        i += 2
        previous = { kind: 'punct', text: '{' }
        readCode(true)
        start = i
      } else i++
    }
    push('template', source.slice(start, i), start)
    i++
    previous = { kind: 'value' }
  }
  const readRegex = () => {
    const start = ++i
    let inClass = false
    while (i < source.length && source[i] !== '\n' && (inClass || source[i] !== '/')) {
      if (source[i] === '\\') i++
      else if (source[i] === '[') inClass = true
      else if (source[i] === ']') inClass = false
      i++
    }
    push('regex', source.slice(start, i), start)
    i++
    while (i < source.length && WORD.test(source[i])) i++ // flags
    previous = { kind: 'value' }
  }
  const regexAllowed = () => !previous || (previous.kind === 'punct' && !')]}'.includes(previous.text))
    || (previous.kind === 'word' && REGEX_KEYWORDS.has(previous.text))
  // Reads code up to the end of the source or, inside a template expression, up to its closing brace.
  function readCode(inTemplate) {
    let depth = 0
    while (i < source.length) {
      const char = source[i]
      if (char === '/' && source[i + 1] === '/') {
        const start = i
        while (i < source.length && source[i] !== '\n') i++
        push('comment', source.slice(start, i), start)
      } else if (char === '/' && source[i + 1] === '*') {
        const start = i
        const end = source.indexOf('*/', i + 2)
        i = end === -1 ? source.length : end + 2
        push('comment', source.slice(start, i), start)
      } else if (char === "'" || char === '"') readQuoted(char)
      else if (char === '`') readTemplate()
      else if ((char === '+' || char === '-') && source[i + 1] === char) {
        // ++ / -- (TEC-95, RD1): a "/" after them is a division, not a regular expression.
        push('code', char + char, i)
        i += 2
        previous = { kind: 'value' }
      }
      else if (char === '/' && regexAllowed()) readRegex()
      else if (WORD.test(char)) {
        const start = i
        while (i < source.length && WORD.test(source[i])) i++
        const text = source.slice(start, i)
        push('code', text, start)
        previous = { kind: /^\d/.test(text) ? 'value' : 'word', text }
      } else {
        if (char === '{') depth++
        if (char === '}') {
          if (inTemplate && depth === 0) {
            i++
            return
          }
          depth--
        }
        if (!/\s/.test(char)) previous = { kind: 'punct', text: char }
        push('code', char, i)
        i++
      }
    }
  }
  readCode(false)
  return tokens
}

export { readSource, WORD }
