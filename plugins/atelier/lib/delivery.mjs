// Delivery of a work item to the client, followed in a companion only (ADR 0089): what may be written
// in the header of its spec (`delivered_at`), what the overview says of it, and the rule of the proof
// by git that its reviewed code is in the branch of the project where it is delivered.
// Pure functions: no access to the disk, git or the environment.

import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'

// A SPIKE delivers no code, nor does an EPIC without an integration branch.
function hasNothingToDeliver(header) {
  return (header.type ?? '').toUpperCase() === 'SPIKE' || (isEpicHeader(header) && !hasIntegrationBranch(header))
}

// Codes of the deliveries that are established.
const DELIVERED_CODES = ['recorded', 'proven', 'nothing-to-deliver']

// Delivery of a done work item, from its spec header and the answer of git (`proof`, undefined when it
// was not sought): { code, at, cause } (`delivery` in types/overview.d.ts), or null when nothing is known.
export function deliveryOf(header, proof) {
  if (header.delivered_at) {
    return { code: 'recorded', at: header.delivered_at }
  }
  if (hasNothingToDeliver(header)) {
    return { code: 'nothing-to-deliver' }
  }
  return proof ?? null
}

export function isDelivered(delivery) {
  return DELIVERED_CODES.includes(delivery?.code)
}

// A done work item whose delivery is not known without asking git.
export function awaitsProof(header) {
  return header.status === 'done' && deliveryOf(header) === null
}

// Why the delivery of the work item `id` cannot be recorded, from its spec header, or null.
export function deliveryRefusal(id, header) {
  const status = header.status || 'draft'
  if (status !== 'done') {
    return `${id} n’est pas clos (statut : ${status}) : seul un chantier « done » se déclare livré.`
  }
  if (header.delivered_at) {
    return `${id} est déjà enregistré comme livré (delivered_at : ${header.delivered_at}).`
  }
  if (hasNothingToDeliver(header)) {
    return `${id} n’a rien à livrer chez le client (SPIKE, ou EPIC sans branche d’intégration).`
  }
  return null
}

// ---------- Proof by git ----------

// Why git cannot verify a delivery, by code.
export const UNVERIFIABLE_CAUSES = {
  'commit-not-found': 'commit revu introuvable',
  'no-reference-branch': 'branche de référence inconnue',
  'base-not-found': 'base du chantier introuvable',
  'incomplete-history': 'historique incomplet',
  timeout: 'délai dépassé',
  'git-failed': 'échec de git',
}

export function unverifiable(cause) {
  return { code: 'unverifiable', cause }
}

// A SHA-1 or SHA-256 hash in full: a name that git would resolve is not a reviewed commit.
export function isFullHash(value) {
  return /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(value ?? '')
}

// Those of `commits` that `message`, the error of a refused fetch, does not cite, whatever its wording. The
// case is ignored: git cites a hash in lower case.
export function commitsNotCited(commits, message) {
  const cited = new Set(message.toLowerCase().match(/[0-9a-f]{40,}/g))
  return commits.filter((commit) => !cited.has(commit.toLowerCase()))
}

// The graph printed by `git rev-list --parents`: Map commit → parents.
export function parseGraph(output) {
  return new Map(output.split('\n').filter(Boolean).map((line) => {
    const [commit, ...parents] = line.split(' ')
    return [commit, parents]
  }))
}

// The commits of `graph` reached from `starts`, without entering those of `excluded`.
function reachable(graph, starts, excluded = new Set()) {
  const found = new Set()
  const toVisit = [...starts]
  while (toVisit.length) {
    const commit = toVisit.pop()
    if (!found.has(commit) && !excluded.has(commit)) {
      found.add(commit)
      toVisit.push(...(graph.get(commit) ?? []))
    }
  }
  return found
}

// `commit` and its ancestors.
export function ancestorsOf(graph, commit) {
  return reachable(graph, [commit])
}

// A common ancestor of `commit` and the reference branch (`inReference`: its commits) that no other one
// descends from, or null.
export function mergeBaseOf(graph, commit, inReference) {
  const own = reachable(graph, [commit], inReference)
  const boundary = [...new Set([...own].flatMap((child) => (graph.get(child) ?? []).filter((parent) => inReference.has(parent))))]
  const older = reachable(graph, boundary.flatMap((common) => graph.get(common) ?? []))
  return boundary.find((common) => !older.has(common)) ?? null
}

// The commits printed with their files by `git log` or `git diff-tree` under `-z --name-only` and a
// format starting with %x00: [{ header, files }].
export function commitsWithFiles(output) {
  const commits = []
  let isHeader = false
  for (const field of output.split('\0')) {
    if (field === '') {
      isHeader = true
    } else if (isHeader) {
      commits.push({ header: field, files: [] })
      isHeader = false
    } else {
      commits.at(-1).files.push(field.replace(/^\n/, ''))
    }
  }
  return commits
}

// The newest commit of the first-parent chain of `tip` that every set of `helds` has, or undefined.
export function newestHeldByAll(graph, tip, helds) {
  let commit = tip
  while (commit && !helds.every((held) => held.has(commit))) {
    commit = graph.get(commit)?.[0]
  }
  return commit
}

// The past states of the reference branch where the code may be found, among `history` (its first-parent
// commits, oldest first): those that touch one of the `files` (a Set) of the work item, once all of them
// have been touched, leaving out the commits that the reviewed one already holds (`held`).
export function statesToTry(history, held, files) {
  const untouched = new Set(files)
  return history.filter((state) => {
    if (held.has(state.commit)) {
      return false
    }
    const touched = state.files.filter((file) => files.has(file))
    for (const file of touched) {
      untouched.delete(file)
    }
    return touched.length > 0 && untouched.size === 0
  })
}

// The proofs given by `output`, the answers of `git merge-tree --stdin --no-messages` to `simulations`
// ([{ id, tree }], `tree` being the one of the state merged into), in their order: Map id → proof. A work
// item is proven when a merge without conflict gives the tree of the state; with a simulation left
// without a whole answer, it is unverifiable for `cause`.
export function proofsFromSimulations(simulations, output, cause = 'timeout') {
  // Each answer ends with an empty field: the last piece is empty, or an answer cut short.
  const answers = output.split('\0\0').slice(0, -1)
  const proofs = new Map()
  simulations.forEach(({ id, tree }, position) => {
    if (proofs.get(id)?.code === 'proven') {
      return
    }
    if (position >= answers.length) {
      proofs.set(id, unverifiable(cause))
      return
    }
    const [clean, merged] = answers[position].split('\0')
    proofs.set(id, { code: clean === '1' && merged === tree ? 'proven' : 'not-proven' })
  })
  return proofs
}

// The proofs the command says on its outputs: a gone base is only in the model, not to be repeated at each run.
const reportedProofs = (proofs) => [...proofs].filter(([, proof]) => proof.cause !== 'base-not-found')

// One line per cause for the deliveries that git cannot verify, `proofs` being Map id → proof.
export function unverifiableWarnings(proofs) {
  const unverified = reportedProofs(proofs).filter(([, proof]) => proof.code === 'unverifiable')
  return [...Map.groupBy(unverified, ([, proof]) => proof.cause)].map(([cause, entries]) => {
    const ids = entries.map(([id]) => id)
    return `Livraison non vérifiable pour ${ids.join(', ')} : ${UNVERIFIABLE_CAUSES[cause]}.`
  })
}

// What the overview says of each proof after the path of its page; the causes of the unverifiable ones are
// given by unverifiableWarnings.
const PROOF_LABELS = { proven: 'Livraison à enregistrer', 'not-proven': 'Livraison non prouvée', unverifiable: 'Livraison non vérifiable' }

// One line per case, naming its work items, `proofs` being Map id → proof.
export function deliveryLines(proofs) {
  return Object.entries(PROOF_LABELS).flatMap(([code, label]) => {
    const ids = reportedProofs(proofs).filter(([, proof]) => proof.code === code).map(([id]) => id)
    return ids.length ? [`${label} pour ${ids.join(', ')}.`] : []
  })
}
