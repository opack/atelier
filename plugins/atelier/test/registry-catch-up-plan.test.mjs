import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as registry from '../lib/registry.mjs'

// The plan of a push on the number registry (ADR 0055), as pure rules: the catch-up of the pending numbers, in the
// order of their file, then the reservation asked, on top of the counters and the reservations read at the tip.
// Played end to end: registry-catch-up.test.mjs.

const { numberRegistryCatchUpWithoutPush, planNumberRegistryCatchUp } = registry

// The identity of another clone, whose reservation a collision names.
const OTHER = { author: 'Camille Martin', date: '2026-12-01T12:00:00+00:00' }
const OURS = { author: 'Test', date: '2026-12-02T12:00:00+00:00' }

// A registry at 133 whose number 131 was taken by FIX-131: its reservations, the most recent first.
const TAKEN = { id: 'FIX-131', title: 'Autre', ...OTHER }
const RESERVATIONS = [
  { id: 'FEAT-133', title: 'Trois', ...OURS },
  { id: 'FEAT-132', title: 'Deux', ...OURS },
  TAKEN,
]

// The identifier, the title and the counters after each commit of the plan.
function commitsOf(plan) {
  return plan.commits.map(({ id, title, counters }) => ({ id, title, counters }))
}

function collisionsOf({ collisions }) {
  return collisions.map(({ id, reservation }) => [id, reservation.id, reservation.title])
}

function belowCounterOf({ belowCounter }) {
  return belowCounter.map(({ id }) => id)
}

describe('plan of the catch-up of the pending numbers', () => {
  it('des numéros libres au-dessus du compteur sont réservés dans l’ordre du fichier, chaque commit avançant son seul compteur jusqu’à lui ; tous rattrapés et écrits [FEAT-125 AC-18]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 130, adr: 55 },
      entries: [{ id: 'ADR 0060', title: 'Un ADR' }, { id: 'FEAT-135', title: 'Loin' }],
      request: null,
      reservations: [],
    })

    assert.deepEqual(commitsOf(plan), [
      { id: 'ADR 0060', title: 'Un ADR', counters: { workItem: 130, adr: 60 } },
      { id: 'FEAT-135', title: 'Loin', counters: { workItem: 135, adr: 60 } },
    ])
    assert.deepEqual(plan.caughtUp, ['ADR 0060', 'FEAT-135'])
    assert.deepEqual([...plan.written], ['ADR 0060', 'FEAT-135'])
    assert.deepEqual([plan.collisions, plan.belowCounter], [[], []])
  })

  it('les deux compteurs rattrapés, puis la réservation demandée au compteur avancé plus un, en dernier commit ; seuls les numéros en attente sont rattrapés [FEAT-125 AC-18]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 130, adr: 55 },
      entries: [{ id: 'FEAT-131', title: 'Hors ligne' }, { id: 'ADR 0056', title: 'Un ADR' }],
      request: { type: 'FIX', title: 'Autre' },
      reservations: [],
    })

    assert.deepEqual(commitsOf(plan), [
      { id: 'FEAT-131', title: 'Hors ligne', counters: { workItem: 131, adr: 55 } },
      { id: 'ADR 0056', title: 'Un ADR', counters: { workItem: 131, adr: 56 } },
      { id: 'FIX-132', title: 'Autre', counters: { workItem: 132, adr: 56 } },
    ])
    assert.deepEqual(plan.caughtUp, ['FEAT-131', 'ADR 0056'])
    assert.deepEqual([plan.collisions, plan.belowCounter], [[], []])
  })

  it('un chantier et un ADR réservés au registre pour le même identifiant sous un autre titre : rien n’est écrit, chacun est en collision avec cette réservation (identifiant, titre, auteur, date), sans rattrapage [FEAT-125 AC-27]', () => {
    const workItem = { id: 'FEAT-131', title: 'Autre sujet', ...OTHER }
    const adr = { id: 'ADR 0056', title: 'Autre', ...OTHER }
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 131, adr: 56 },
      entries: [{ id: 'FEAT-131', title: 'Hors ligne' }, { id: 'ADR 0056', title: 'Local' }],
      request: null,
      reservations: [adr, workItem],
    })

    assert.deepEqual(commitsOf(plan), [])
    assert.deepEqual(collisionsOf(plan), [['FEAT-131', 'FEAT-131', 'Autre sujet'], ['ADR 0056', 'ADR 0056', 'Autre']])
    assert.deepEqual(plan.collisions[0].reservation, workItem)
    assert.deepEqual(plan.collisions[1].reservation, adr)
    assert.deepEqual([plan.caughtUp, [...plan.written], plan.belowCounter], [[], [], []])
  })

  it('un numéro pris au registre par un autre identifiant : rien n’est écrit, la collision nomme la réservation lue (identifiant, titre, auteur, date), sans rattrapage [FEAT-125 AC-19]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 133, adr: 55 },
      entries: [{ id: 'FEAT-131', title: 'Titre' }],
      request: null,
      reservations: RESERVATIONS,
    })

    assert.deepEqual(commitsOf(plan), [])
    assert.equal(plan.collisions.length, 1)
    assert.equal(plan.collisions[0].id, 'FEAT-131')
    assert.deepEqual(plan.collisions[0].reservation, TAKEN)
    assert.deepEqual([plan.caughtUp, [...plan.written], plan.belowCounter], [[], [], []])
  })

  it('un numéro sous le compteur sans aucune réservation : rien n’est écrit, il est classé sous le compteur, distinct d’une collision [FEAT-125 AC-24]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 133, adr: 55 },
      entries: [{ id: 'FEAT-129', title: 'Titre' }],
      request: null,
      reservations: RESERVATIONS,
    })

    assert.deepEqual(commitsOf(plan), [])
    assert.deepEqual(belowCounterOf(plan), ['FEAT-129'])
    assert.deepEqual([plan.caughtUp, [...plan.written], plan.collisions], [[], [], []])
  })

  it('une collision puis un numéro au-dessus du compteur, puis la réservation demandée : seul ce numéro et la réservation sont écrits, au compteur avancé par le rattrapage [FEAT-125 AC-18, AC-19]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 133, adr: 55 },
      entries: [{ id: 'FEAT-131', title: 'Titre' }, { id: 'FEAT-140', title: 'Plus loin' }],
      request: { type: 'FEAT', title: 'Nouveau' },
      reservations: RESERVATIONS,
    })

    assert.deepEqual(commitsOf(plan), [
      { id: 'FEAT-140', title: 'Plus loin', counters: { workItem: 140, adr: 55 } },
      { id: 'FEAT-141', title: 'Nouveau', counters: { workItem: 141, adr: 55 } },
    ])
    assert.deepEqual(plan.caughtUp, ['FEAT-140'])
    assert.deepEqual(collisionsOf(plan), [['FEAT-131', 'FIX-131', 'Autre']])
    assert.deepEqual(plan.belowCounter, [])
  })

  it('un numéro réservé plus haut dans le même passage compte parmi les réservations des suivants : le même numéro pour un autre identifiant est une collision avec lui [FEAT-125 AC-19]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 130, adr: 55 },
      entries: [{ id: 'FEAT-135', title: 'Loin' }, { id: 'FIX-135', title: 'Même numéro' }],
      request: null,
      reservations: [],
    })

    assert.deepEqual(commitsOf(plan), [{ id: 'FEAT-135', title: 'Loin', counters: { workItem: 135, adr: 55 } }])
    assert.deepEqual(collisionsOf(plan), [['FIX-135', 'FEAT-135', 'Loin']])
    assert.deepEqual(plan.caughtUp, ['FEAT-135'])
    assert.deepEqual([...plan.written], ['FEAT-135'])
  })
})

describe('catch-up of a pass that was not pushed', () => {
  it('sans push, seuls restent rattrapés les numéros déjà au registre, et seules les collisions avec une réservation du registre ; celles avec un numéro écrit dans ce passage disparaissent [FEAT-125 AC-19, AC-20]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 133, adr: 55 },
      entries: [
        { id: 'FEAT-132', title: 'Deux' },
        { id: 'FEAT-140', title: 'Plus loin' },
        { id: 'FEAT-131', title: 'Titre' },
        { id: 'FIX-140', title: 'Même numéro' },
        { id: 'FEAT-129', title: 'Trou' },
      ],
      request: { type: 'FEAT', title: 'Nouveau' },
      reservations: RESERVATIONS,
    })

    const outcome = numberRegistryCatchUpWithoutPush(plan)

    assert.deepEqual(plan.caughtUp, ['FEAT-132', 'FEAT-140'], 'poussé, FEAT-140 serait rattrapé')
    assert.deepEqual(collisionsOf(plan), [['FEAT-131', 'FIX-131', 'Autre'], ['FIX-140', 'FEAT-140', 'Plus loin']], 'poussé, FIX-140 serait en collision')
    assert.deepEqual(outcome.caughtUp, ['FEAT-132'])
    assert.deepEqual(collisionsOf(outcome), [['FEAT-131', 'FIX-131', 'Autre']])
    assert.deepEqual(belowCounterOf(outcome), ['FEAT-129'])
  })

  it('sans push, un numéro classé sous le compteur par un numéro écrit dans ce passage n’y reste pas ; seul y reste un numéro sous le compteur lu [FEAT-125 AC-24]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 130, adr: 55 },
      entries: [
        { id: 'FEAT-135', title: 'Loin' },
        { id: 'FEAT-133', title: 'Entre deux' },
        { id: 'FEAT-129', title: 'Trou' },
      ],
      request: null,
      reservations: [],
    })

    const outcome = numberRegistryCatchUpWithoutPush(plan)

    assert.deepEqual(belowCounterOf(plan), ['FEAT-133', 'FEAT-129'], 'poussé, FEAT-133 serait sous le compteur avancé à 135')
    assert.deepEqual(belowCounterOf(outcome), ['FEAT-129'])
    assert.deepEqual([outcome.caughtUp, outcome.collisions], [[], []])
  })

  it('sans push, un ADR classé sous le compteur des ADR par un ADR écrit dans ce passage n’y reste pas ; seul y reste un ADR sous le compteur lu [FEAT-125 AC-24]', () => {
    const plan = planNumberRegistryCatchUp({
      counters: { workItem: 130, adr: 55 },
      entries: [
        { id: 'ADR 0060', title: 'Loin' },
        { id: 'ADR 0058', title: 'Entre deux' },
        { id: 'ADR 0050', title: 'Trou' },
      ],
      request: null,
      reservations: [],
    })

    const outcome = numberRegistryCatchUpWithoutPush(plan)

    assert.deepEqual(belowCounterOf(plan), ['ADR 0058', 'ADR 0050'], 'poussé, ADR 0058 serait sous le compteur avancé à 60')
    assert.deepEqual(belowCounterOf(outcome), ['ADR 0050'])
    assert.deepEqual([outcome.caughtUp, outcome.collisions], [[], []])
  })
})
