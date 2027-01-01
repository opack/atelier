// Markdown tables of the documents of a work item: their rows and cells. Pure: no I/O.

// The line under the header of a table (`|---|:--:|`).
export const SEPARATOR_ROW = /^\|?[\s:|-]+\|?$/

// Cells of a table row line: raw text between the pipes, with its bounds in the whole text
// (`start` inclusive, `end` exclusive) and its trimmed `text`.
export function rowCells(line, lineStart) {
  const first = line.indexOf('|')
  const cells = []
  let start = first + 1
  const bounds = []
  for (let index = first + 1; index < line.length; index++) {
    if (line[index] === '|') {
      bounds.push([start, index])
      start = index + 1
    }
  }
  if (line.slice(start).trim()) {
    bounds.push([start, line.length])
  }
  for (const [from, to] of bounds) {
    cells.push({ start: lineStart + from, end: lineStart + to, text: line.slice(from, to).trim() })
  }
  return cells
}
