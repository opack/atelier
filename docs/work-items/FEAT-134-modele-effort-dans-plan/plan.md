# Plan : FEAT-134 Modèle et effort par tranche dans le plan

## Approche
Un seul lecteur strict du plan, `planForm` (`lib/slices-plan.mjs`), dont toutes les lectures dérivent : tranches, choix de « Revue du chantier », problèmes de forme.
Pour la rupture, le mécanisme « illisible » existant (`activeUnreadable`) s'étend au plan : statut, hooks, titre et arrêt de l'autopilote suivent sans code propre. Les commandes refusent par une fonction à part, hors de `requireWorkItemVocabulary`, que `check-plan` et `commit-docs` appellent aussi.
`resolveAgentSettings` reste pure et reçoit les choix du plan.

## Fichiers et couches touchés
Chemins relatifs à `plugins/atelier/`, sauf le site.
- `lib/slices-plan.mjs` (nouveau) : lecteur du plan ; n'importe pas `slices.mjs`, qui en dérive ses lectures.
- `lib/common-tables.mjs` (nouveau) : lecture de tableau, reprise de `epic-lots.mjs` et partagée avec lui.
- `lib/agent-settings.mjs` : `PLAN_AGENTS` (les cinq sous-agents réglables) et la source `plan`.
- `lib/` : `common`, `slices`, `epic-lots`, `vocabulary`, `decisions-slices`, `decisions-proofs`, `work-item-facts`, `list`, `overview`, `overview-page-texts`, `overview-page-work-items`, `next-step`, `review`.
- `lib/cli/` : `language`, `relations`, `next-step`, `stop-hook`, `title`, `agent-settings`, `tdd`, `review`, `close`, `slices`, `decisions`, et les modules des autres commandes d'AC-7.
- `types/overview.d.ts` : nouveau code d'étape `plan-unreadable`, `schemaVersion` inchangé.
- `templates/plan.md`, `templates/en/plan.md`.
- Skills `plan`, `build`, `review`, `write-tests`, `autopilot`, `new` ; agents `planner`, `implementer`, `reviewer`, `test-writer`.
- `site/` : pages listées au §3 de la spec, `agent/autopilot.md` et `reference/limites.md` ; descriptions des options dans `.claude-plugin/plugin.json`.

## Tranches
1. Lecture de la nouvelle forme (tableau partagé, lecteur, vocabulaire, dossier de décisions, templates, reprise des tests) — AC couverts : AC-1, AC-2, AC-6, AC-22 — TDD : oui — Supervision : full
   - Toute la reprise des tests existants se fait ici, avant que le gel ne protège leurs lignes (SD10), en deux commits : passage à un utilitaire commun encore à l'ancienne forme (suite verte), puis bascule de l'utilitaire et tests nouveaux (rouges).
   - `planOf` (`test/helpers.mjs`) n'écrit aucun TDD : lui en donner un, réglable, sinon ses plans sont illisibles en tranche 3.
   - Retirer ce qui ne sert plus : `segmentSeparators`, les expressions régulières de segments, `planReasonOf`.
   - Lecture testée aussi en CRLF.
2. Problèmes de forme dans `check-plan` — AC couverts : AC-3, AC-4, AC-5 — TDD : oui — Supervision : full
3. Plan illisible du chantier actif : statut, hooks, autopilote, refus des commandes — AC couverts : AC-7, AC-9 — TDD : oui — Supervision : full
   - AC-7 sauf `agent-settings`, couvert en tranche 5.
   - `stop-hook` : ne pas appliquer `headerOnly` à cette cause, il effacerait une réouverture de tests en attente.
   - Le cas « TDD non déclaré » de `setReviewedUpdate` devient inatteignable. Son test (`tdd-slice.test.mjs`) se retire en tranche 1, avant le gel ; le code, ici.
4. Plan illisible dans `list` et `overview` — AC couverts : AC-8, AC-9 — TDD : oui — Supervision : full
5. Modèle et effort lus dans le plan — AC couverts : AC-7, AC-10, AC-11, AC-12, AC-13, AC-14, AC-15, AC-16 — TDD : oui — Supervision : full
   - La commande ne lit le disque que pour un sous-agent réglable, et n'échoue ni hors projet ni sans configuration.
6. Skills et agents — AC couverts : AC-17, AC-18 — TDD : non (textes vérifiés en revue) — Supervision : full
   - `test/agent-settings-docs.test.mjs` fige les sources citées par les skills : y ajouter `plan`, seulement là où le sous-agent est réglable.
   - En `minimal`, l'entrée `(Claude)` du journal renvoie au « Détail » du plan sans le recopier (ADR 0070).
7. Site et « Mise à jour » — AC couverts : AC-19 — TDD : non (textes vérifiés en revue) — Supervision : full
8. Essai sous l'autopilote et ADR 0062 — AC couverts : AC-20, AC-21 — TDD : non — Supervision : full — sans livrable de code
   - `/atelier:autopilot` est réservé à l'utilisateur : l'essai demande sa participation.

## Preuves ponctuelles
Aucune.

## Risques et points d'attention
- Plan lu de travers en silence (`sliceState` conclut à une tranche unique, et `set-tdd` changerait le `tdd` du chantier entier) : tranches 2 et 3 à la suite, relecture ligne à ligne de `sliceState` et des refus sans écriture.
- Entre les tranches 1 et 3, la branche lit mal un plan à l'ancienne forme : sans effet, le plugin actif est celui de `main` et rien ne se fusionne avant la clôture.
- Performance de `status` et des hooks : analyse du texte déjà chargé, aucun appel git ajouté.
- Plans ouverts à la fusion : liste à refaire au bilan (§3 de la spec).
- Le seuil de mots de `plan.md` compte les `|` des tableaux : simple avertissement, à noter en suite au bilan.
