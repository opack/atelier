// Lexical reader of the describe / it / test declarations of a node:test file (TEC-95).
// Pure: no import. It tokenizes the source (strings, templates with nested ${}, comments and
// regular expressions are skipped as units), then follows the brackets to know, for each
// declaration, which describes enclose it and whether that nesting is established.

const DECLARATION_NAMES = new Set(['describe', 'it', 'test'])
const MODIFIERS = new Set(['only', 'skip', 'todo'])
// Members that may follow describe / it / test without changing what they declare ("each" is read apart).
const MEMBERS = new Set([...MODIFIERS, 'each'])
// Exports of node:test that declare nothing: importing only these keeps the file readable.
const SAFE_EXPORTS = new Set(['describe', 'it', 'test', 'before', 'after', 'beforeEach', 'afterEach', 'mock', 'assert', 'snapshot', 'run'])
const CLOSERS = { ')': '(', ']': '[', '}': '{' }
// After these words a "/" starts a regular expression, not a division.
const REGEX_KEYWORDS = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'])
const ESCAPES = { n: '\n', t: '\t', r: '\r', 0: '\0' }

class Unterminated extends Error {}

// Reads the escape sequence whose backslash is at text[index] → { value, next }.
function readEscape(text, index) {
  const char = text[index + 1] ?? ''
  if (char === '\n') return { value: '', next: index + 2 }
  if (char in ESCAPES) return { value: ESCAPES[char], next: index + 2 }
  const code = char === 'u' && text[index + 2] === '{' ? /^\{([0-9a-fA-F]+)\}/.exec(text.slice(index + 2))
    : char === 'u' ? /^([0-9a-fA-F]{4})/.exec(text.slice(index + 2))
      : char === 'x' ? /^([0-9a-fA-F]{2})/.exec(text.slice(index + 2)) : null
  if (code) return { value: String.fromCodePoint(parseInt(code[1], 16)), next: index + 2 + code[0].length }
  return { value: char, next: index + 2 }
}

function readString(text, start) {
  const quote = text[start]
  let value = ''
  let index = start + 1
  while (index < text.length) {
    const char = text[index]
    if (char === '\\') {
      const escape = readEscape(text, index)
      value += escape.value
      index = escape.next
    } else if (char === quote) return { value, next: index + 1 }
    else if (char === '\n') throw new Unterminated()
    else { value += char; index++ }
  }
  throw new Unterminated()
}

function skipRegex(text, start) {
  let index = start + 1
  let inClass = false
  while (index < text.length) {
    const char = text[index]
    if (char === '\n') throw new Unterminated()
    if (char === '\\') index += 2
    else if (char === '[') { inClass = true; index++ }
    else if (char === ']') { inClass = false; index++ }
    else if (char === '/' && !inClass) {
      index++
      while (/[a-z]/i.test(text[index] ?? '')) index++
      return index
    } else index++
  }
  throw new Unterminated()
}

// Known limit (OD2): after the ")" of an if / while / for / with or the "}" of a block, a "/" is read
// as a division; a regex there containing a quote or a backtick may desynchronize the reading
// (usually ending as 'unterminated', the safe side).
function regexAllowed(previous) {
  if (!previous) return true
  if (previous.type === 'punct') return !CLOSERS[previous.value] && previous.value !== '++' && previous.value !== '--'
  return previous.type === 'id' && REGEX_KEYWORDS.has(previous.value)
}

// Pushes the tokens of text, from start, into out → index after the last one read. With
// inTemplate, stops after the "}" that closes a template expression. Throws Unterminated.
function scan(text, start, out, inTemplate) {
  let index = start
  let depth = 0
  const readTemplate = (from) => {
    let value = ''
    let hasExpression = false
    const expression = []
    let at = from + 1
    while (at < text.length) {
      const char = text[at]
      if (char === '\\') {
        const escape = readEscape(text, at)
        value += escape.value
        at = escape.next
      } else if (char === '`') return { token: { type: 'template', value, hasExpression, expression }, next: at + 1 }
      else if (char === '$' && text[at + 1] === '{') {
        at = scan(text, at + 2, expression, true)
        value += ' '
        hasExpression = true
      } else { value += char; at++ }
    }
    throw new Unterminated()
  }
  while (index < text.length) {
    const char = text[index]
    const next = text[index + 1]
    if (/\s/.test(char)) index++
    else if (char === '/' && next === '/') {
      while (index < text.length && text[index] !== '\n') index++
    } else if (char === '/' && next === '*') {
      const end = text.indexOf('*/', index + 2)
      if (end < 0) throw new Unterminated()
      index = end + 2
    } else if (char === "'" || char === '"') {
      const read = readString(text, index)
      out.push({ type: 'string', value: read.value })
      index = read.next
    } else if (char === '`') {
      const read = readTemplate(index)
      out.push(read.token)
      index = read.next
    } else if (char === '/' && regexAllowed(out.at(-1))) {
      index = skipRegex(text, index)
      out.push({ type: 'regex' })
    } else if (/^[\p{L}_$]/u.test(text.slice(index, index + 2))) {
      const word = /^[\p{L}\p{N}_$]+/u.exec(text.slice(index))[0]
      out.push({ type: 'id', value: word })
      index += word.length
    } else if (/[0-9]/.test(char)) {
      index += /^[\w.]+/.exec(text.slice(index))[0].length
      out.push({ type: 'number' })
    } else if (char === '=' && next === '>') {
      out.push({ type: 'punct', value: '=>' })
      index += 2
    } else if ((char === '+' || char === '-') && next === char) {
      out.push({ type: 'punct', value: char + char })
      index += 2
    } else {
      if (inTemplate && char === '{') depth++
      else if (inTemplate && char === '}') {
        if (depth === 0) return index + 1
        depth--
      }
      out.push({ type: 'punct', value: char })
      index++
    }
  }
  if (inTemplate) throw new Unterminated()
  return index
}

// Whether tokens (a template's expressions included, nested ones too) hold a word or string that may declare a test.
function mentionsDeclaration(tokens) {
  return tokens.some((token, index) => (token.type === 'id' && (DECLARATION_NAMES.has(token.value) || token.value === 'suite') && !(tokens[index - 1]?.value === '.'))
    || (token.type === 'string' && token.value === 'node:test')
    || (token.type === 'template' && (token.value === 'node:test' || mentionsDeclaration(token.expression))))
}

const isPunct = (token, value) => token?.type === 'punct' && token.value === value
const isId = (token, value) => token?.type === 'id' && (value === undefined || token.value === value)
const isLiteral = (token) => token?.type === 'string' || token?.type === 'template'
const endsName = (token) => isPunct(token, ',') || isPunct(token, ')')

// Whether the import statement starting at tokens[index] brings node:test in under another name.
function renamesNodeTest(tokens, index) {
  const first = tokens[index + 1]
  if (!(isPunct(first, '{') || isPunct(first, '*') || isId(first))) return false
  let end = index + 1
  while (end < tokens.length && tokens[end].type !== 'string') end++
  if (tokens[end]?.value !== 'node:test') return false
  const clause = tokens.slice(index + 1, end)
  if (clause.some((token) => isPunct(token, '*') || isId(token, 'as')) || (isId(clause[0]) && clause[0].value !== 'test')) return true
  const open = clause.findIndex((token) => isPunct(token, '{'))
  return open >= 0 && clause.slice(open).some((token) => isId(token) && !isId(token, 'from') && !SAFE_EXPORTS.has(token.value))
}

const isNodeTest = (token) => (token?.type === 'string' || token?.type === 'template') && token.value === 'node:test'

// Index of the import / export keyword that opens the clause ending at tokens[end], or -1.
function clauseStart(tokens, end) {
  for (let at = end - 1; at >= 0; at--) {
    if (isId(tokens[at]) && (tokens[at].value === 'import' || tokens[at].value === 'export') && !isPunct(tokens[at - 1], '.')) return at
  }
  return -1
}

// Where a node:test string may sit: marks as exempt the tokens of the import / export clauses ending in
// a "from" string and of the destructuring of a require('node:test'), and returns the indexes of the
// node:test strings that are not the end of a safe import or of a safe destructured require.
function scanSources(tokens) {
  const exempt = new Set()
  const unsafe = new Set()
  const exemptRange = (from, to) => { for (let at = from; at <= to; at++) exempt.add(at) }
  tokens.forEach((token, index) => {
    const previous = tokens[index - 1]
    if (token.type === 'string' && isId(previous, 'from')) {
      const start = clauseStart(tokens, index)
      if (start >= 0) exemptRange(start, index)
      if (isNodeTest(token) && (start < 0 || tokens[start].value !== 'import' || renamesNodeTest(tokens, start))) unsafe.add(index)
    } else if (isNodeTest(token) && isId(previous, 'import')) {
      exemptRange(index - 1, index)
    } else if (isNodeTest(token)) {
      const call = index - 2
      const required = isPunct(previous, '(') && isId(tokens[call], 'require') && !isPunct(tokens[call - 1], '.')
      const closed = isPunct(tokens[index + 1], ')') && !['.', '[', '('].some((value) => isPunct(tokens[index + 2], value))
      let open = call - 3
      while (open >= 0 && !isPunct(tokens[open], '{')) open--
      const destructured = required && isPunct(tokens[call - 1], '=') && isPunct(tokens[call - 2], '}') && open >= 0
      if (destructured) exemptRange(open, call - 2)
      const names = destructured ? tokens.slice(open + 1, call - 2) : []
      const plain = names.every((name) => isPunct(name, ',') || (isId(name) && SAFE_EXPORTS.has(name.value)))
      if (!(required && closed && destructured && plain)) unsafe.add(index)
    }
  })
  return { exempt, unsafe }
}

// source: text of a test file → { declarations: [{ kind, name, path, established }], unreadable: [{ reason }] }.
// kind: 'describe' or 'test'. path: names of the enclosing describes then the declaration's own;
// established: the path is exactly known (literal names all along, nesting established).
export function readTestDeclarations(source) {
  const text = source.replace(/\r\n/g, '\n')
  const tokens = []
  let broken = false
  try {
    scan(text, 0, tokens, false)
  } catch (error) {
    if (!(error instanceof Unterminated)) throw error
    broken = true
  }
  const declarations = []
  const unreadable = []
  const stack = []
  let pendingCall = null
  let aliased = false
  const reportAlias = () => {
    if (aliased) return
    aliased = true
    unreadable.push({ reason: 'alias' })
  }

  const declare = (index) => {
    const word = tokens[index].value
    let at = index + 1
    if (isPunct(tokens[at], '.') && isId(tokens[at + 1]) && !MEMBERS.has(tokens[at + 1].value)) {
      unreadable.push({ reason: 'member' })
      return
    }
    if (isPunct(tokens[at], '.') && MODIFIERS.has(tokens[at + 1]?.value)) at += 2
    else if (isPunct(tokens[at], '.') && isId(tokens[at + 1], 'each')) {
      unreadable.push({ reason: 'each' })
      return
    }
    if (!isPunct(tokens[at], '(')) {
      // A modifier not followed by a call (it.only alone, it.skip.call(...)) is a reference that may hide a declaration.
      if (at > index + 1) reportAlias()
      return
    }
    const argument = tokens[at + 1]
    const literal = isLiteral(argument) && endsName(tokens[at + 2])
    if (!literal) {
      unreadable.push({ reason: 'non-literal-name' })
      return
    }
    const generated = argument.type === 'template' && argument.hasExpression
    const bodyFrame = stack.findLast((frame) => frame.body)
    const top = stack.at(-1)
    const nested = stack.length === 0 || top.body !== undefined
    if (generated) unreadable.push({ reason: 'generated-name' })
    if (!nested) unreadable.push({ reason: 'nesting' })
    const declaration = {
      kind: word === 'describe' ? 'describe' : 'test',
      name: argument.value,
      path: [...(bodyFrame ? bodyFrame.body.path : []), argument.value],
      established: !generated && nested && (!bodyFrame || bodyFrame.body.established),
    }
    declarations.push(declaration)
    if (word === 'describe') pendingCall = { at, declaration }
  }

  const { exempt, unsafe } = scanSources(tokens)
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]
    const previous = tokens[index - 1]
    if (unsafe.has(index)) unreadable.push({ reason: 'renamed-import' })
    if (token.type === 'template' && mentionsDeclaration(token.expression)) unreadable.push({ reason: 'generated-name' })
    if (token.type === 'id' && !isPunct(previous, '.')) {
      if (token.value === 'suite' && (isPunct(tokens[index + 1], '(') || isPunct(tokens[index + 1], '.'))) unreadable.push({ reason: 'suite' })
      else if (DECLARATION_NAMES.has(token.value) && !isId(previous, 'function') && !exempt.has(index)) {
        // A bare reference that is neither a call nor a member access may hide a declaration under another name.
        if (isPunct(tokens[index + 1], '(') || isPunct(tokens[index + 1], '.')) declare(index)
        else reportAlias()
      }
    } else if (token.type === 'id' && token.value === 'test' && isPunct(tokens[index + 1], '(') && isLiteral(tokens[index + 2])) {
      unreadable.push({ reason: 't-test' })
    } else if (token.type === 'punct') {
      if (token.value === '(' || token.value === '[' || token.value === '{') {
        const frame = { char: token.value }
        const top = stack.at(-1)
        if (pendingCall?.at === index) frame.call = pendingCall
        else if (token.value === '{' && top?.call && !top.call.bodyFound && (isPunct(previous, '=>') || isPunct(previous, ')'))) {
          top.call.bodyFound = true
          frame.body = top.call.declaration
        }
        stack.push(frame)
      } else if (CLOSERS[token.value]) {
        if (stack.pop()?.char !== CLOSERS[token.value]) broken = true
      }
    }
  }
  if (broken || stack.length > 0) unreadable.push({ reason: 'unterminated' })
  return { declarations, unreadable }
}
